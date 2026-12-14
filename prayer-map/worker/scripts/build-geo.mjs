// Builds the Prayer Map geography from public data:
//   church-site/prayer-map/map.json   state outlines (SVG paths) for the public map
//   church-site/prayer-map/counties/XX.json county outlines for one state, drawn when the map zooms into it
//   prayer-map/worker/src/places.json counties and cities per state, with map positions
//   prayer-map/worker/src/zips.json   ZIP codes (state, city, map position) for "community" pins
// Positions use the same Albers USA projection as the us-atlas "albers" files (975 x 610).
// Run from prayer-map/worker: npm run geo
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { geoAlbersUsa, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const require = createRequire(join(HERE, '..', 'package.json'));
const CITIES_CSV = 'https://raw.githubusercontent.com/kelvins/US-Cities-Database/main/csv/us_cities.csv';

const STATES = {
	'01': ['AL', 'Alabama'], '02': ['AK', 'Alaska'], '04': ['AZ', 'Arizona'], '05': ['AR', 'Arkansas'], '06': ['CA', 'California'],
	'08': ['CO', 'Colorado'], '09': ['CT', 'Connecticut'], '10': ['DE', 'Delaware'], '12': ['FL', 'Florida'], '13': ['GA', 'Georgia'],
	'15': ['HI', 'Hawaii'], '16': ['ID', 'Idaho'], '17': ['IL', 'Illinois'], '18': ['IN', 'Indiana'], '19': ['IA', 'Iowa'],
	'20': ['KS', 'Kansas'], '21': ['KY', 'Kentucky'], '22': ['LA', 'Louisiana'], '23': ['ME', 'Maine'], '24': ['MD', 'Maryland'],
	'25': ['MA', 'Massachusetts'], '26': ['MI', 'Michigan'], '27': ['MN', 'Minnesota'], '28': ['MS', 'Mississippi'], '29': ['MO', 'Missouri'],
	'30': ['MT', 'Montana'], '31': ['NE', 'Nebraska'], '32': ['NV', 'Nevada'], '33': ['NH', 'New Hampshire'], '34': ['NJ', 'New Jersey'],
	'35': ['NM', 'New Mexico'], '36': ['NY', 'New York'], '37': ['NC', 'North Carolina'], '38': ['ND', 'North Dakota'], '39': ['OH', 'Ohio'],
	'40': ['OK', 'Oklahoma'], '41': ['OR', 'Oregon'], '42': ['PA', 'Pennsylvania'], '44': ['RI', 'Rhode Island'], '45': ['SC', 'South Carolina'],
	'46': ['SD', 'South Dakota'], '47': ['TN', 'Tennessee'], '48': ['TX', 'Texas'], '49': ['UT', 'Utah'], '50': ['VT', 'Vermont'],
	'51': ['VA', 'Virginia'], '53': ['WA', 'Washington'], '54': ['WV', 'West Virginia'], '55': ['WI', 'Wisconsin'], '56': ['WY', 'Wyoming']
};

const round = (n) => Math.round(n * 10) / 10;
const projection = geoAlbersUsa().scale(1300).translate([487.5, 305]);
const planar = geoPath(null).digits(1);

function parseCsv(text) {
	const rows = [];
	for (const line of text.split(/\r?\n/).slice(1)) {
		if (!line) continue;
		const cells = [];
		let cell = '', quoted = false;
		for (const ch of line) {
			if (ch === '"') quoted = !quoted;
			else if (ch === ',' && !quoted) { cells.push(cell); cell = ''; }
			else cell += ch;
		}
		cells.push(cell);
		rows.push(cells);
	}
	return rows;
}

function largestPolygonCentroid(geometry) {
	if (geometry.type !== 'MultiPolygon') return planar.centroid(geometry);
	let best = null, bestArea = -1;
	for (const coordinates of geometry.coordinates) {
		const polygon = { type: 'Polygon', coordinates };
		const area = planar.area(polygon);
		if (area > bestArea) { bestArea = area; best = polygon; }
	}
	return planar.centroid(best);
}

const statesTopo = JSON.parse(await readFile(require.resolve('us-atlas/states-albers-10m.json'), 'utf8'));
const countiesTopo = JSON.parse(await readFile(require.resolve('us-atlas/counties-albers-10m.json'), 'utf8'));

const map = { width: 975, height: 610, states: [] };
const places = {};
const countyShapes = {};
for (const state of feature(statesTopo, statesTopo.objects.states).features) {
	const entry = STATES[state.id];
	if (!entry) continue;
	const [abbr, name] = entry;
	const [[x0, y0], [x1, y1]] = planar.bounds(state);
	const [cx, cy] = largestPolygonCentroid(state.geometry);
	map.states.push({ abbr, name, d: planar(state), box: [round(x0), round(y0), round(x1), round(y1)] });
	places[abbr] = { name, x: round(cx), y: round(cy), counties: [], cities: [] };
	countyShapes[abbr] = [];
}
map.states.sort((a, b) => a.name.localeCompare(b.name));

for (const county of feature(countiesTopo, countiesTopo.objects.counties).features) {
	const entry = STATES[String(county.id).slice(0, 2)];
	if (!entry) continue;
	const [cx, cy] = largestPolygonCentroid(county.geometry);
	countyShapes[entry[0]].push([county.properties.name, planar(county)]);
	const list = places[entry[0]].counties;
	if (!list.some((c) => c[0] === county.properties.name)) list.push([county.properties.name, round(cx), round(cy)]);
}

const response = await fetch(CITIES_CSV);
if (!response.ok) throw new Error(`City list answered ${response.status}`);
for (const [, abbr, , city, county, lat, lon] of parseCsv(await response.text())) {
	const state = places[abbr];
	if (!state || !city) continue;
	const point = projection([Number(lon), Number(lat)]);
	if (!point) continue;
	if (state.cities.some((c) => c[0] === city)) continue;
	state.cities.push([city, county, round(point[0]), round(point[1])]);
}

for (const state of Object.values(places)) {
	state.counties.sort((a, b) => a[0].localeCompare(b[0]));
	state.cities.sort((a, b) => a[0].localeCompare(b[0]));
}

const zips = {};
for (const [zip, row] of Object.entries(require('zipcodes/lib/codes.js').codes)) {
	if (!places[row.state] || !/^\d{5}$/.test(zip)) continue;
	const point = projection([row.longitude, row.latitude]);
	if (!point) continue;
	zips[zip] = [row.state, row.city, round(point[0]), round(point[1])];
}

const mapFile = join(ROOT, 'church-site', 'prayer-map', 'map.json');
const placesFile = join(HERE, '..', 'src', 'places.json');
await mkdir(dirname(mapFile), { recursive: true });
await writeFile(mapFile, JSON.stringify(map));
await writeFile(placesFile, JSON.stringify(places));
await writeFile(join(HERE, '..', 'src', 'zips.json'), JSON.stringify(zips));
const countiesDir = join(ROOT, 'church-site', 'prayer-map', 'counties');
await mkdir(countiesDir, { recursive: true });
for (const [abbr, shapes] of Object.entries(countyShapes)) await writeFile(join(countiesDir, `${abbr}.json`), JSON.stringify(shapes));
const counts = Object.values(places).reduce((t, s) => [t[0] + s.counties.length, t[1] + s.cities.length], [0, 0]);
console.log(`${map.states.length} states, ${counts[0]} counties, ${counts[1]} cities, ${Object.keys(zips).length} ZIP codes`);
