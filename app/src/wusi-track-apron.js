/* Track and court boundaries are shared with the sports surfaces. The two
 * inset runs and the opening between them follow the 2025/26 orthophotos. */
(function (Y) {
 'use strict';
 const green = 'site-walk-wusi-track-apron', red = 'site-walk-wusi-track-insets';
 const west = [[309.512, 555.150], [317.847, 698.840]];
 const east = [[321.930, 538.018], [325.619, 615.975], [327.788, 664.697], [329.590, 698.263]];
 const courts = [288, 198, 287];
 const runs = [[557, 623], [637, 693]];
 const north = west[0][1], south = east[3][1];
 const clamp = t => Math.max(0, Math.min(1, t));
 function lineX(a, b, z) {
  return a[0] + (b[0] - a[0]) * ((z - a[1]) / (b[1] - a[1]));
 }
 function courtSegment(z) {
  return z < east[1][1] ? 0 : z < east[2][1] ? 1 : 2;
 }
 function section(z) {
  const index = courtSegment(z);
  const inset = 312.85 + .0548 * (z - 569);
  return [lineX(...west, z), inset, inset + 4, lineX(east[index], east[index + 1], z)];
 }
 function courtHeight(z, objectHeight) {
  const index = courtSegment(z);
  const at = i => objectHeight(courts[i], lineX(east[i], east[i + 1], z), z) + .20;
  // Adjacent court slabs differ by centimetres. Join them over a metre.
  for (let i = 1; i < east.length - 1; i++) {
   const t = z - east[i][1] + .5;
   if (t >= 0 && t <= 1) return at(i - 1) * (1 - t) + at(i) * t;
  }
  return at(index);
 }
 function heightAt(x, z, objectHeight) {
  const [left, , , right] = section(z);
  const track = objectHeight(248, left, z) + .15;
  return track + (courtHeight(z, objectHeight) - track) * clamp((x - left) / (right - left));
 }
 const breaks = [north, ...runs.flat(), south];
 for (const [, z] of east.slice(1, -1)) breaks.push(z - .5, z, z + .5);
 breaks.sort((a, b) => a - b);
 const stations = [north];
 for (let i = 1; i < breaks.length; i++) {
  const span = breaks[i] - breaks[i - 1], steps = Math.ceil(span / 4);
  for (let j = 1; j <= steps; j++) stations.push(breaks[i - 1] + span * j / steps);
 }
 function surface(key, objectHeight) {
  const mesh = new Y.Geo.Geometry();
  const corners = z => section(z).map(x => [x, heightAt(x, z, objectHeight), z]);
  let previous = corners(north);
  for (let i = 1; i < stations.length; i++) {
   const z = stations[i], current = corners(z), mid = (z + stations[i - 1]) / 2;
   const hasInset = runs.some(([start, end]) => start < mid && mid < end);
   for (let j = 0; j < 3; j++) {
    if ((hasInset && j === 1) === (key === red)) {
     mesh.quad(previous[j], current[j], current[j + 1], previous[j + 1]);
    }
   }
   previous = current;
  }
  return mesh;
 }
 function emit(engine) {
  const height = Y.CampusTerrain?.ready ? Y.CampusTerrain.objectHeight : () => 0;
  for (const [key, color] of [[green, '#7c9d8b'], [red, '#b57264']]) {
   engine.add(key, surface(key, height), Y.M.identity(), color, [11, 248, 0, 0]);
  }
 }
 Y.WusiTrackApron = {heightAt, surface, handles: key => key === green || key === red, emit};
})(YY);
