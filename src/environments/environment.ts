/* =====================================================================
   FILE: src/environments/environment.ts
   WHY:  One place for settings that change between "now" (fake data)
         and "later" (the Laravel backend).

   HOW THE SWITCHES WORK
   - useMockApi:  true  -> staff (and later the gallery) read JSON files
                           from /public/mock-api. Students always call
                           Laravel since Lab 10B.
   - useMockAuth: true  -> login, /me and logout go to the Express mock
                  false -> they go to Laravel Sanctum (Lab 10C)
   - apiUrl is RELATIVE: the dev-server proxy (proxy.conf.json) forwards
     /api and /sanctum to Laravel on 127.0.0.1:8000. One origin means
     no CORS, and Angular adds the X-XSRF-TOKEN header for us.
   ===================================================================== */
export const environment = {
  useMockApi: true, // staff (and later the gallery) still read JSON files
  useMockAuth: false, // LAB 9B: login, /me and logout go to Laravel
  apiUrl: '/api', // relative: the dev server proxy forwards /api to Laravel
};
