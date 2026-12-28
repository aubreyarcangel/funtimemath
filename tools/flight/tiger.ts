/**
 * The Sky Tiger alone, for looking at it while it is drawn (not part of the build, never deployed).
 * URL parameters: pose (stand | gallop | rear | fly | glide), ph (the stride or wing beat, 0 to 1),
 * yaw (degrees: 0 from behind, 90 from its right side, 180 from the front), pitch (degrees, camera
 * looking down), dist (camera distance), set (JSON: pose values to change, for trying a pose),
 * bg (none: nothing behind the tiger, for a picture that stands it on something else). `window.__tiger.ready` is true once drawn.
 */
import * as THREE from 'three';
import { createKit } from '../../src/flight/materials';
import { painter } from '../../src/flight/paint';
import { POSE_GLIDE, POSE_REAR, POSE_STAND, applyPose, buildTiger, poseFly, poseGallop } from '../../src/flight/tiger';

const q = new URLSearchParams(location.search);
const name = q.get('pose') ?? 'stand';
const ph = Number(q.get('ph') ?? 0.25);
const yaw = (Number(q.get('yaw') ?? 90) * Math.PI) / 180;
const tilt = (Number(q.get('pitch') ?? 8) * Math.PI) / 180;
const dist = Number(q.get('dist') ?? 7);

const bare = q.get('bg') === 'none';
if (bare) document.documentElement.style.background = document.body.style.background = 'transparent';

const canvas = document.createElement('canvas');
document.body.append(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: bare });
renderer.setPixelRatio(window.devicePixelRatio || 1);
renderer.setSize(innerWidth, innerHeight, false);
renderer.setClearColor(0x1a171e, bare ? 0 : 1);
const kit = createKit(renderer);
const tiger = buildTiger(kit, painter(document));
const scene = new THREE.Scene();
scene.add(tiger.group);
const pose = { ...({ stand: POSE_STAND(), gallop: poseGallop(ph), rear: POSE_REAR(), fly: poseFly(ph), glide: POSE_GLIDE() }[name] ?? POSE_STAND()), ...(JSON.parse(q.get('set') ?? '{}') as object) };
applyPose(tiger, pose, 0);
// Rearing turns about the hind feet: keep the body in the middle of the frame.
tiger.group.position.set(0, 1.3, -pose.pitch * 0.85);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 100);
const look = new THREE.Vector3(0, 1.4 - pose.pitch * 0.6, 0);
camera.position.set(Math.sin(yaw) * Math.cos(tilt) * dist, look.y + Math.sin(tilt) * dist, -Math.cos(yaw) * Math.cos(tilt) * dist);
camera.lookAt(look);
renderer.render(scene, camera);
(window as unknown as { __tiger: { ready: boolean } }).__tiger = { ready: true };
