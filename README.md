# Setup
1. console.firebase.google.com > Add project > Build > Realtime Database > Create database.
2. Rules tab, paste and Publish:
   {"rules": {"exchange": {".read": true, ".write": true}}}
3. Project settings > Your apps > Web (</>) > copy the config into config.js (include databaseURL).
4. Edit NAMES in config.js.
5. Upload these files to a GitHub repo, then vercel.com > Add New > Project > Import > Deploy.

To reset: delete the "exchange" node in the Realtime Database.
