# Najm GeoLocator UI

Angular SPA scaffold for the Najm GeoLocator POC.

## Run

```bash
npm install
npm start
```

## Configure

Edit `src/assets/config/app-config.json`:

- `apiBaseUrl`
- `signalRBaseUrl`
- `googleMapsApiKey`

## Notes

- Google Maps is loaded with `@googlemaps/js-api-loader`.
- Real-time updates are consumed through SignalR and applied incrementally to the map and dashboard.
- Filter persistence uses browser local storage.
