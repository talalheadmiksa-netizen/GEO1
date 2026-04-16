window.routeGenerator = {
  randomPoint(geography){
    const bounds = geography === 'Saudi'
      ? {minLat:16.0,maxLat:31.5,minLng:34.5,maxLng:55.8}
      : {minLat:29.0,maxLat:33.5,minLng:34.8,maxLng:39.3};

    return {
      lat: +(Math.random() * (bounds.maxLat - bounds.minLat) + bounds.minLat).toFixed(6),
      lng: +(Math.random() * (bounds.maxLng - bounds.minLng) + bounds.minLng).toFixed(6)
    };
  },

  buildRoute(from,to,steps=24){
    const route=[];
    for(let i=0;i<=steps;i++){
      const ratio=i/steps;
      route.push({
        lat:+(from.lat + ((to.lat-from.lat)*ratio)).toFixed(6),
        lng:+(from.lng + ((to.lng-from.lng)*ratio)).toFixed(6)
      });
    }
    return route;
  }
}
