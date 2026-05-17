import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { ZipDemographics, CountyDemographics } from './demographics';

export type ZipFeature = Feature<Polygon | MultiPolygon, ZipDemographics>;
export type CountyFeature = Feature<Polygon | MultiPolygon, CountyDemographics>;

export type ZipFeatureCollection = FeatureCollection<Polygon | MultiPolygon, ZipDemographics>;
export type CountyFeatureCollection = FeatureCollection<Polygon | MultiPolygon, CountyDemographics>;

/** Lightweight bbox tuple used by Turf and Mapbox. */
export type BBox = [number, number, number, number];
