import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';

import { icons } from '@/constants';
import { useFetch } from '@/lib/fetch';
import { calculateDriverTimes, calculateRegion, generateMarkersFromData } from '@/lib/map';
import { useDriverStore, useLocationStore } from '@/store';
import { Driver, MarkerData } from '@/types/type';

const directionsAPI = process.env.EXPO_PUBLIC_DIRECTIONS_API_KEY;

const Map = () => {
  const { userLongitude, userLatitude, destinationLatitude, destinationLongitude } =
    useLocationStore();
  const { selectedDriver, setDrivers } = useDriverStore();

  const { data: drivers, loading, error } = useFetch<Driver[]>('/(api)/driver');
  const [markers, setMarkers] = useState<MarkerData[]>([]);

  useEffect(() => {
    console.log('Map :: drivers changed', drivers);
    if (Array.isArray(drivers)) {
      if (!userLatitude || !userLongitude) {
        console.log('Map :: no user coords yet');
        return;
      }

      const newMarkers = generateMarkersFromData({
        data: drivers,
        userLatitude,
        userLongitude,
      });

      console.log('Map :: generated markers', newMarkers);
      setMarkers(newMarkers);
    }
  }, [drivers, userLatitude, userLongitude]);

  useEffect(() => {
    console.log('Map :: markers / destination changed', {
      markersLength: markers.length,
      destinationLatitude,
      destinationLongitude,
    });

    if (
      markers.length > 0 &&
      destinationLatitude !== undefined &&
      destinationLongitude !== undefined
    ) {
      calculateDriverTimes({
        markers,
        userLatitude,
        userLongitude,
        destinationLatitude,
        destinationLongitude,
      }).then((driversWithTimes) => {
        console.log('Map :: calculated driver times', driversWithTimes);
        setDrivers(driversWithTimes as MarkerData[]);
      });
    }
  }, [markers, destinationLatitude, destinationLongitude, userLatitude, userLongitude, setDrivers]);

  const region = calculateRegion({
    userLatitude,
    userLongitude,
    destinationLatitude,
    destinationLongitude,
  });

  console.log('Map :: render', {
    loading,
    userLatitude,
    userLongitude,
    region,
    driversCount: drivers?.length,
  });

  if (loading || (!userLatitude && !userLongitude))
    return (
      <View className="flex w-full items-center justify-between">
        <ActivityIndicator size="small" color="#000" />
      </View>
    );

  if (error)
    return (
      <View className="flex w-full items-center justify-between">
        <Text>Error: {error}</Text>
      </View>
    );

  return (
    <MapView
      provider={PROVIDER_DEFAULT}
      className="h-full w-full rounded-2xl"
      style={{ flex: 1 }} 
      tintColor="black"

      mapType="standard"
      showsPointsOfInterest={false}
      initialRegion={region}
      showsUserLocation={true}
      userInterfaceStyle="light">
      {markers.map((marker, index) => {
        console.log(`Map :: rendering marker ${index}`, marker);
        return (
          <Marker
            key={marker.id}
            coordinate={{
              latitude: marker.latitude,
              longitude: marker.longitude,
            }}
            title={marker.title}
            image={selectedDriver === +marker.id ? icons.selectedMarker : icons.marker}
          />
        );
      })}

      {destinationLatitude && destinationLongitude && (
        <>
          {console.log('Map :: rendering destination & directions')}
          <Marker
            key="destination"
            coordinate={{
              latitude: destinationLatitude,
              longitude: destinationLongitude,
            }}
            title="Destination"
            image={icons.pin}
          />
          <MapViewDirections
            origin={{
              latitude: userLatitude!,
              longitude: userLongitude!,
            }}
            destination={{
              latitude: destinationLatitude,
              longitude: destinationLongitude,
            }}
            apikey={directionsAPI!}
            strokeColor="#0286FF"
            strokeWidth={2}
            onReady={(result) => console.log('MapViewDirections onReady', result)}
            onError={(errorMessage) => console.log('MapViewDirections error', errorMessage)}
          />
        </>
      )}
    </MapView>
  );
};

export default Map;
