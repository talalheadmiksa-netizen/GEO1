export interface SurveyorMarkerRef {
  getPosition(): google.maps.LatLng;
  setPosition(latLng: google.maps.LatLng): void;
  setIconUrl(url: string): void;
  setLabel(label: google.maps.MarkerLabel | null): void;
  getVisible(): boolean;
  setVisible(visible: boolean): void;
  getMap(): google.maps.Map | google.maps.StreetViewPanorama | null;
  setMap(map: google.maps.Map | null): void;
  addClickListener(handler: () => void): void;
  addRightClickListener(handler: (event: MouseEvent) => void): void;
  setRotation(degrees: number): void;
}
