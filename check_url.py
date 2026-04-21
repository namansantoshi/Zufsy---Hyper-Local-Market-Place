import subprocess
import re

# This is a bit tricky since it's a running background command.
# But I can't easily grep a background command's *current* output from here without tools.
# I'll just try to run a command that prints the URL and exits quickly if possible.
# Actually, expo start --tunnel stays open.
# I'll just try to guess the tunnel URL from the ngrok logs if possible? No.

# Let's try to run `npx expo url --tunnel` if it exists (older expo had this).
# Newer expo has `npx expo start --tunnel`.

print("Checking for URL...")
