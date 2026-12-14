#!/bin/bash
# Rockstar inventory FTP inbox v1.1 | Updated 2026-12-08 14:30 UTC
#
# Paste this whole file into a new DigitalOcean droplet's "User data" box (Ubuntu 24.04).
# Before pasting, replace PASTE_FEED_UPLOAD_URL_HERE with the dealer's feed upload URL
# (callcoach.rockstarai.app/inventory/setup > Load > "Copy feed upload URL").
#
# What it sets up:
#   - one FTP/FTPS (port 21) and SFTP (port 22) login per dealer, landing in /srv/feeds/<dealer>/upload
#   - every 5 minutes, the newest finished file in that folder is posted to the dealer's feed URL
#   - the login details are written to /root/ftp-accounts.txt (read it from the droplet's Console)
# Add another dealer later, from the droplet's Console:  add-feed-dealer <dealer-slug> [feed-upload-url]
# Set or change a dealer's feed URL later:                set-feed-url <dealer-slug> <feed-upload-url>
# FEED_URL may stay as the placeholder; files that arrive before the URL is set are posted once it is.

FEED_DEALER="jayhodgeford"
FEED_URL="PASTE_FEED_UPLOAD_URL_HERE"

set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y vsftpd openssl unzip curl ufw fail2ban

PUBLIC_IP="$(curl -s http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address)"
mkdir -p /srv/feeds /etc/rockstar-feeds
groupadd -f feeds
grep -qx /usr/sbin/nologin /etc/shells || echo /usr/sbin/nologin >> /etc/shells
touch /etc/vsftpd.userlist

openssl req -x509 -nodes -days 3650 -newkey rsa:2048 -subj "/CN=${PUBLIC_IP}" \
	-keyout /etc/ssl/private/vsftpd.key -out /etc/ssl/certs/vsftpd.crt
chmod 600 /etc/ssl/private/vsftpd.key

cat > /etc/vsftpd.conf <<EOF
listen=YES
listen_ipv6=NO
anonymous_enable=NO
local_enable=YES
write_enable=YES
local_umask=022
chroot_local_user=YES
allow_writeable_chroot=YES
user_sub_token=\$USER
local_root=/srv/feeds/\$USER/upload
userlist_enable=YES
userlist_file=/etc/vsftpd.userlist
userlist_deny=NO
pasv_enable=YES
pasv_min_port=40000
pasv_max_port=40100
pasv_address=${PUBLIC_IP}
ssl_enable=YES
allow_anon_ssl=NO
force_local_data_ssl=NO
force_local_logins_ssl=NO
rsa_cert_file=/etc/ssl/certs/vsftpd.crt
rsa_private_key_file=/etc/ssl/private/vsftpd.key
xferlog_enable=YES
pam_service_name=vsftpd
seccomp_sandbox=NO
EOF

cat > /etc/ssh/sshd_config.d/50-rockstar-feeds.conf <<'EOF'
Match Group feeds
	ChrootDirectory /srv/feeds/%u
	ForceCommand internal-sftp -d /upload
	PasswordAuthentication yes
	AllowTcpForwarding no
	X11Forwarding no
EOF

cat > /usr/local/bin/add-feed-dealer <<'EOF'
#!/bin/bash
# Usage: add-feed-dealer <dealer-slug> [feed-upload-url]
# Creates the dealer's FTP/SFTP login and folder, and saves the URL its files are posted to (or set it later with set-feed-url).
set -euo pipefail
slug="$1"
url="${2:-}"
[[ "$slug" =~ ^[a-z0-9-]+$ ]] || { echo "dealer slug must be lowercase letters, digits or dashes"; exit 1; }
id "$slug" >/dev/null 2>&1 || useradd --home-dir "/srv/feeds/$slug" --no-create-home --shell /usr/sbin/nologin --gid feeds "$slug"
install -d -o root -g root -m 755 "/srv/feeds/$slug"
install -d -o "$slug" -g feeds -m 755 "/srv/feeds/$slug/upload"
grep -qx "$slug" /etc/vsftpd.userlist || echo "$slug" >> /etc/vsftpd.userlist
if [[ "$url" == https://* ]]; then /usr/local/bin/set-feed-url "$slug" "$url"; fi
umask 077
password="$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | head -c 20)"
echo "$slug:$password" | chpasswd
ip="$(curl -s http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address)"
{
	echo "=== $slug ($(date -u '+%Y-%m-%d %H:%M UTC')) ==="
	echo "Host:      $ip"
	echo "Protocol:  SFTP on port 22 (preferred), or FTP / FTPS on port 21 (passive mode)"
	echo "Username:  $slug"
	echo "Password:  $password"
	echo "Folder:    / (upload the inventory CSV, or a ZIP holding one, to the folder you land in)"
	echo "Schedule:  daily or more often; each file replaces the dealer's whole inventory"
	echo
} >> /root/ftp-accounts.txt
chmod 600 /root/ftp-accounts.txt
systemctl reload vsftpd ssh 2>/dev/null || systemctl restart vsftpd ssh
echo "Added $slug. Login details: cat /root/ftp-accounts.txt"
EOF
chmod 755 /usr/local/bin/add-feed-dealer

cat > /usr/local/bin/set-feed-url <<'EOF'
#!/bin/bash
# Usage: set-feed-url <dealer-slug> <feed-upload-url>
set -euo pipefail
[[ "${2:-}" == https://* ]] || { echo "Usage: set-feed-url <dealer-slug> <https feed upload URL>"; exit 1; }
id "$1" >/dev/null 2>&1 || { echo "No dealer $1; run add-feed-dealer first"; exit 1; }
umask 077
printf '%s\n' "$2" > "/etc/rockstar-feeds/$1.url"
echo "Feed URL saved for $1. New files are posted within 5 minutes."
EOF
chmod 755 /usr/local/bin/set-feed-url

cat > /usr/local/bin/rockstar-feed-push <<'EOF'
#!/bin/bash
# Posts each dealer's newest finished upload to its feed URL, once per file. Run every 5 minutes by a systemd timer.
set -uo pipefail
log() { echo "$(date -u '+%Y-%m-%dT%H:%M:%SZ') $*" >> /var/log/rockstar-feeds.log; }
for conf in /etc/rockstar-feeds/*.url; do
	[ -e "$conf" ] || continue
	slug="$(basename "$conf" .url)"
	dir="/srv/feeds/$slug/upload"
	stamp="/var/lib/rockstar-feeds/$slug.sent"
	mkdir -p /var/lib/rockstar-feeds
	# Newest file that has not changed for 2 minutes, so a file still uploading is left for the next run.
	file="$(find "$dir" -maxdepth 2 -type f -mmin +2 -printf '%T@ %p\n' 2>/dev/null | sort -nr | head -n 1 | cut -d' ' -f2-)"
	[ -n "$file" ] || continue
	if [ -e "$stamp" ] && [ ! "$file" -nt "$stamp" ]; then continue; fi
	body="$(mktemp)"
	case "${file,,}" in
		*.zip) unzip -p "$file" "$(unzip -Z1 "$file" | grep -iE '\.(csv|txt|tsv)$' | head -n 1)" > "$body" ;;
		*) cp "$file" "$body" ;;
	esac
	answer="$(curl -sS --max-time 120 -X POST -H 'content-type: text/csv' --data-binary "@$body" -w ' HTTP %{http_code}' "$(cat "$conf")" 2>&1)"
	rm -f "$body"
	log "$slug $(basename "$file"): ${answer:0:600}"
	if [[ "$answer" == *" HTTP 200" ]]; then touch -r "$file" "$stamp"; fi
	# Keep two weeks of files.
	find "$dir" -maxdepth 2 -type f -mtime +14 -delete
done
EOF
chmod 755 /usr/local/bin/rockstar-feed-push

cat > /etc/systemd/system/rockstar-feed-push.service <<'EOF'
[Unit]
Description=Post new dealer inventory files to Rockstar

[Service]
Type=oneshot
ExecStart=/usr/local/bin/rockstar-feed-push
EOF
cat > /etc/systemd/system/rockstar-feed-push.timer <<'EOF'
[Unit]
Description=Post new dealer inventory files to Rockstar every 5 minutes

[Timer]
OnBootSec=2min
OnUnitActiveSec=5min

[Install]
WantedBy=timers.target
EOF

ufw allow 22/tcp
ufw allow 21/tcp
ufw allow 40000:40100/tcp
ufw --force enable
systemctl enable --now fail2ban vsftpd rockstar-feed-push.timer
systemctl restart vsftpd ssh

/usr/local/bin/add-feed-dealer "$FEED_DEALER" "$FEED_URL"
