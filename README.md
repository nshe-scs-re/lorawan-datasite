This repo contains all related code for a senior project.

## Have application stood up via Docker

Navigate to root of the project folder and run:
`docker compose up -d --build`

Having the application stood up via Docker allows for all components to run simultaneously without needing to have a terminal open for every single component. Application should be available via http://localhost:8080 after running the command. The local Nginx configuration listens for HTTP, not HTTPS.

On Linux, if Docker reports `permission denied` for `/var/run/docker.sock`, run the command with `sudo`. Adding your account to the `docker` group avoids `sudo` but grants root-equivalent control of the machine.

If you run into a 502 Bad Gateway error, Nginx may be holding onto stale IP address. To fix, restart the nginx container:
`docker compose restart nginx`

## Run UI tests

The UI unit tests use Vitest. From the repository root, run all UI tests with:
`cd src/ui && npm run test`

To run a single page's tests, tag the page you want to test. For example:
`npm run test -- WelcomePage`
or
`npm run test -- MapPage`

To test a single sensor class, tag the class you want to test. For example:
`npm run test -- MapSensor`
or
`npm run test -- OnboardSensorRequest`

To keep Vitest running and rerun tests as files change, use `npm test:watch`.

## Login, onboarding, and sensor workflow

### Log in and register

- Open **Log in** in the site navigation and submit your email and password. The UI sends a `POST /api/logins` request to the existing Login API.
- Use **Register** on the same page to create an account with first name, last name, email, and a password of at least eight characters. The UI sends `POST /api/logins/register`; after registration, log in with the new account.
- After a successful login, **Onboarding** appears in the navigation. **Log out** removes it. The saved profile is kept in browser `sessionStorage` for the current tab.
- The onboarding form is available to signed-in users and submits through `OnboardingService.submitRequest()`. It collects the POC name/email, device credentials, type/make/model, project association, coordinates, deployment date, existing close-up/context image asset IDs, and optional comments. Contact values are prefilled from login and editable. Device type choices are `soil_moisture`, `air_temperature`, and `tilt`; project association is a text field until an approved project list exists.
- The form includes JoinEUI because the existing request model and API require it, although it was not in the supplied field list. The API accepts image asset IDs rather than uploads, so the form does not upload photo files.

The current Login API returns a user profile but does not issue an authenticated session or token. The login state only controls what the browser displays; it is not authorization, and it does not protect API endpoints from direct requests. Add server-side session/token validation before treating onboarding access or other protected operations as secure.

### Map and sensor data

- The device map loads sensors through `SensorService.getAllSensors()`. For local development without the SCS-RE database, keep `USE_MOCK_SENSORS` set to `true` in `src/ui/src/features/test_sensors/mockSensors.ts`.
- Hover over or click a map marker to open its compact, auto-positioned preview. Use **View sensor data** in the preview to open the sensor data page. Marker colors identify sensor type and fade toward gray as readings age; sensors are offline after 24 hours without a reading. The current-value indicator on the sensor data page uses that sensor's historical 5th–95th percentile range.
- The sensor data page shows the sensor name/classification, project, deployment date, connection status, current value, photos/placeholders, all loaded readings in a table, CSV download, and a link to the graph page.
- The graph page shows the selected sensor's full available time series and data table without filter controls. It offers CSV export and SVG graph download; the plotted measurement is chosen automatically based on sensor classification. Historical data is requested from each sensor's deployment date so the map can calculate percentiles. Large deployments may make map loading take longer.
- Actual deployment images are not served by the current asset API. The UI shows the project's default fallback images and indicates when a non-default asset ID cannot be resolved; image-serving support is needed to show uploaded deployment photos.

## About menu

The **About** navigation dropdown contains Overview, FAQs, Meet the team, Partners, Data policy, and Contact us. The Overview and team pages use the supplied project and team descriptions. FAQ answers, partner details/links, the approved data policy (including the network name), and the contact email still need to be provided to complete their sections.

## Web asset database tool
### How to run
To make the addition of website assets easier when adding text, a javascript tool has been created. To run the rool, cd into the `db` folder and run the following: `npm run db:tool:asset`

This will open a menu with the following options:
1. Add new asset
        
    This option will allow you to fill out the needed fields for assets one by one. When filling in text used for the UI, make the file_path "assets/ui.txt" and the file_type "plain/text". These can be subject to change, but should be consistent. If you add a folder with images for the ui, make sure the file_path matches the file path of that ui image.

2. View all asset IDs

    This option will list all assets and their IDs in table form.

3. Edit asset by ID

    Using an ID obtained from option 2, you can edit any field of an asset. If you don't want to edit a part of the asset (i.e the title), just leave it blank.

4. View asset details by ID
        
    Using an ID obtained from option 2, you can view the fields of an asset. This option will allow you to view the created_at and updated_at datetime information.

5. Exit
        
    This option exits the tool and returns to the CLI. Additionally, you can use ctrl+c to close the tool at any time. If the process is inturupted mid asset edit or in the middle of adding a new asset, no changes or additions will be made.

### Category and Tag information

All assets will have a category and tag. For this project, categories will associate with the pages while tags associate to the component the asset is used for. The list of categories is as follows:

- home
- map
- onboarding
- data
- technology
- about
- api
- global (This category is used for all things that are used globally around the project. For example, the project title and logo.)
- test

As stated previously, tags refer to the ui component the asset is used for. For example, all things used in the global header should have a "header" tag and be in the "global" category. Or if a the data page has an "information" component that has a title asset and data legend asset, the resulting assets would be as follows:

- `asset title: information_title, category: data, tag: information`
- `asset title: information_data_legend, category: data, tag: information`

These should be read as "the information_title and informaiton_data_legend assets are on the data page and in the information component"

## User database tool
### How to run
To make viewing and adding website users easier, a javascript tool has been created. To run the tool, cd into the `db` folder and run the following: `npm run db:tool:user`

This will open a menu with the following options:
1. View all users

    This option will list all users, their IDs, whether they are active or can onboard, and their last login in table form. Password hashes are never shown.

2. Add a user

    This option will allow you to fill out the first name, last name, email, and password of a new user one by one. The user is created through the login API's register route (`/api/logins/register`), so the API must be running (e.g. with `docker compose up`). By default the tool uses `http://localhost:8080/api/logins/register`; set the `REGISTER_URL` environment variable to use a different address.

3. View a user's logs by user ID

    Using an ID obtained from option 1, you can view every login for that user, including the IP address and time, newest first.

4. Exit

    This option exits the tool and returns to the CLI. Additionally, you can use ctrl+c to close the tool at any time.

## Onboarding request database tool
### How to run
To make viewing onboarding requests easier, a javascript tool has been created. To run the tool, cd into the `db` folder and run the following: `npm run db:tool:request`

This will open a menu with the following options:
1. View all requests

    This option will list all requests, their IDs, statuses, device, sensor, project, contact email, and the number of comments and images in table form.

2. View all requests by status

    This option will ask you to pick a status (pending, approved, or denied) and then list only the requests with that status, in the same table form as option 1.

3. View request by ID

    Using an ID obtained from option 1 or 2, you can view everything about a request: its status, device metadata, project history, comments, and images.

4. Exit

    This option exits the tool and returns to the CLI. Additionally, you can use ctrl+c to close the tool at any time.

## Sensor Image Defaults
There currently exists two images that exists as 'defaults' for the context and close up image on a sensor. The asset ids related to these are 3 for close up and 4 for context. They are stored in `src/ui/src/features/features/sensors/test_sensors/test_sensor_images`. If a sensor is loaded and the images cannot be pulled without error, these images should populate the needed image. 

## Service Files (The communication from backend to SCS-RE database)
There are three service files: `SensorService.ts`, `DataService.ts`, and `OnboardingService.ts`

These files are used to allow the frontend to communicate with the science data database of sensors. To allow for easy local testing, go to the `mockSensors.ts` file loced at `src/ui/src/features/sensors/test_sensors/mockSensors` and set `USE_MOCK_SENSORS` to true. This boolean controls whether local mock sensor information is pulled or if the science data is used. Setting the value to true means you want to use the local mock sensors and setting it to false means you want to use the science data database of sensors. 

None of the service files hold SQL. They send fetch requests to the Science Data API (see below), which owns all of the SQL. Every service function that talks to the API is `async`, so call it with `await`.

Each service class has a list of functions meant to be used by the frontend. Their function names, uses, and parameters are explained below

### SensorService.ts
1. <b>getAllSensors()</b>

    This function returns all sensors from the SCS-RE database. This function's purpose is to map out all sensors listed within the database. Given that this list could be way more than is reasonable, another function allows you to obtain all sensors within a longitude and latitude range. If using mock sensor data, it will simply return all mock sensors that have been created. The return type for this function is MapSensor[] and contains MapSensor objects ready to be mapped.

2. <b>getSensor(devEui)</b>

    This function returns a MapSensor object with the corresponding device EUI passed as the parameter. This function's purpose is to be called when clicking into a sensor. When a used decides to view sensor data, this function should be called to ensure the most up-to-date information is called. This function sends a new request to the Science Data API to ensure the data about the sensor is accurate. For mock sensors, it works the exact same way except it pulls from the created mock sensors.

3. <b>getSensorsWithinRange(longMin, longMax, latMin, latMax)</b>

    This is the previously mentioned function that returns the sensors within a square region. The Science Data API uses the same query as getAllSensors with another WHERE statement to ensure the latitude and longitude values fall within that range. This should be used in conjunction with leafpad so that the only sensors displayed are the ones that can be seen.

### DataService.ts
1. <b>getLatestData(devEui)</b>

    This function takes in a device's EUI and returns the latest data for that sensor. This function should mainly be called by the following function, but is available to call if needed. Ideally, it should not since the following function does the same, but applies it to all sensors on the map.

2. <b>getLatestDataForAll(MapSensor[])</b>

    This function takes in the array of MapSensor objects that the frontend is tracking. Upon calling this function, all mapped sensors have their most recent data initialized. This is needed for the MapSensor objects since the SensorService does not return any data with the Sensors it returns. This function should be called immediately after getting an array of MapSensors either from the `getAllSensors()` function or with the `getSensorsWithinRange()` function. This function does not return anything, it instead only updates the past MapSensor objects.

3. <b>getDataInDateRange(devEui, mindDate, maxDate)</b>

    As the function name implies, this function returns an array of Data objects for a sensor within a date range. The function takes the device EUI, the minimum date, and maximum date. This function should be called when graphing points on the graph. Since the user should be able to define the range of data they view, this function will allow for that graph to not just be static. 

### OnboardingService.ts
1. <b>submitRequest(OnboardSensorRequest)</b>

    Sends `request.convertToJson()` to the Science Data API, which adds the request to our onboard request database with the initial pending status of 0. Sets the request id on the passed object and returns it.

2. <b>updateRequestStatus(requestId, statusValue)</b>

    Approves (1) or denies (2) a sensor. It can also send a sensor back to pending (0). This is meant to be called after the Slack approval response.

3. <b>registerSensor(requestId)</b>

    Has the Science Data API take an approved request and submit it to the SCS-RE database. Returns the new SCS-RE device id. The SCS-RE SQL must be reviewed by SCS-RE before we ever use it.

4. <b>submitSensorPhoto(image, sensorName, photoType)</b>

    Call this with the image file the user adds to the onboarding form (for example `fileInput.files[0]` from an `<input type="file" accept="image/*">`), the sensor's name, and `"close_up"` or `"context"`. It throws if the file is not an image, so wrap it in a `try`/`catch` and show the error to the user.

    If it is an image, it makes a 256px wide thumbnail, then the Login/Asset API saves the full sized image to `src/ui/src/features/sensor_photos/full/<photoType>/` and the thumbnail to `src/ui/src/features/sensor_photos/thumbnail/<photoType>/`. Both files have the same name, based on the sensor's name (a PNG close up of `Creek 1` is saved as `Creek_1.png`). Saving a photo for the same sensor again replaces the old one and keeps the same asset id.

    Only the full sized image is added to the asset db, with the `sensor_photo` category and the `close_up` or `context` tag, because a sensor only keeps one close up and one context asset id. `submitSensorPhoto` returns that one asset id as a number. Use it as the request's close up or context asset id. To show the thumbnail, use `getSensorPhotoThumbnail` below.

    ```ts
    try {
        const closeUpAssetId = await submitSensorPhoto(fileInput.files![0], devName, "close_up");
        // use closeUpAssetId when making the OnboardSensorRequest
    } catch (error) {
        // show (error as Error).message to the user
    }
    ```

    It sends each image to `PUT /api/assets/sensor-photos/:size/:photoType/:fileName` on the Login/Asset API, with the raw image as the body. `size` is `full` or `thumbnail`. The full image returns `{ "asset_id": number }` and the thumbnail returns `{}`.

### webAssets.ts
1. <b>getSensorPhotoThumbnail(assetId)</b>

    Takes the asset id of a full sized sensor photo (the id `submitSensorPhoto` returned, or a sensor's close up or context asset id), confirms the asset is in the `sensor_photo` category, and returns that asset with `file_path` pointing at its thumbnail in `sensor_photos/thumbnail/` instead of `sensor_photos/full/`. The thumbnail is not its own asset, so `asset_id` is still the full image's id. It throws if the asset does not exist or is not a sensor photo. It calls `GET /api/assets/sensor-photos/thumbnail/:assetId` on the Login/Asset API.

    The default `Close_up_not_found` and `Context_not_found` assets (ids 3 and 4) have no thumbnail file yet, so use the full image for those.

## Science Data API

Located in `src/science-data-api`. It talks to two databases:
- `onboard_db.js`: our onboard request SQLite database
- `scsre_db.js`: the SCS-RE PostgreSQL database

| Method | Endpoint | Body / query | Used by |
|---|---|---|---|
| POST | `/api/onboarding/requests` | `OnboardSensorRequest.convertToJson()` | `submitRequest` |
| PATCH | `/api/onboarding/requests/:requestId/status` | `{ "status": 0 \| 1 \| 2 }` | `updateRequestStatus` |
| POST | `/api/onboarding/requests/:requestId/register` | none | `registerSensor` |
| GET | `/api/sensors` | none | `getAllSensors` |
| GET | `/api/sensors?longMin=&longMax=&latMin=&latMax=` | all four bounds | `getSensorsWithinRange` |
| GET | `/api/sensors/:devEUI` | none | `getSensor` |
| GET | `/api/sensors/:devEUI/data/latest` | none | `getLatestData` |
| GET | `/api/sensors/:devEUI/data?minDate=&maxDate=` | ISO dates | `getDataInDateRange` |
| GET | `/api/projects/names` | none | project association in onboarding form |

### Project names

`GET /api/projects/names` returns every unique project name in the SCS-RE `project` table, sorted A–Z, as a plain array of strings. Empty or missing names are left out. It is meant to fill the project dropdown on the onboarding request form. Because `registerSensor` matches projects by exact `project_name`, picking from this list instead of typing the name stops typos from creating duplicate projects.

### Configuration

Create a `.env` file in the root of the project (it is git ignored) with the SCS-RE credentials and Docker Compose will pass the values to the container:

```
SCSRE_DB_HOST=
SCSRE_DB_PORT=5432
SCSRE_DB_NAME=
SCSRE_DB_USER=
SCSRE_DB_PASSWORD=
SCSRE_DB_SSL=true
```

If any of the SCS-RE host, name, user or password values are missing, the register endpoint and every `/api/sensors` endpoint return 503. Fill these in once SCS-RE provides credentials, then set `USE_MOCK_SENSORS` to false in `mockSensors.ts`.

## Login API

The login api contains two post options. Login or Register. Login expects a json with fields for `email, password` and the Register expects a json with fields `first_name, last_name, email, password`. If a login is successful, then it will return all but the user's hashed password as a response. If a register is successful, it will return a 201 response code and the user information (without the password).

The login API uses `db/user_logins/user_login.db`, which is initialized from `db/user_logins/user_login_schema.sql`. If you change the schema, initialize the database with the project’s database setup before running the API.

## Download CSV

The function call is within DataService.ts and is called downloadSensorDataCsv() with a MapSensor object as its parameter. This will take the MapSensor object and use the data within it to create a CSV file and download that same file. If instead you would just like to create the CSV file and not do the download, call sensorDataToCsv() with a MapSensor as its parameter. This function will return a string that contains all headers in the first line and then the data for each header in the lines bellow with each new line attributed to a new Data entry.