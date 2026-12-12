import test from 'node:test';
import assert from 'node:assert/strict';
import { displayPhoto, uploadedVideoSrc, videoFileError, VIDEO_MAX_BYTES } from '../lib/propertyMedia.ts';
import { toPublicProperty, toPublicPropertyCard } from '../lib/publicProperty.ts';

const photo = 'https://res.cloudinary.com/wdigf6v9/image/upload/v7/biens/maison.jpg';
const clip = 'https://res.cloudinary.com/wdigf6v9/video/upload/v7/lemeille-patrimoine/visites/' + 'a'.repeat(32);

test('Le filigrane suit les photos et leur ordre, sans modifier les originaux', () => {
  const sources = [photo, photo.replace('maison','terrasse')];
  const p = { images: sources, photoWatermark: true };
  const pub = toPublicProperty(p);
  assert.deepEqual(pub.images, sources.map(src => displayPhoto(src,true)));
  assert.match(pub.images[0], /filigrane-v1.*g_south_east/);
  assert.equal(displayPhoto(pub.images[0], true), pub.images[0]);
  assert.deepEqual(toPublicPropertyCard(p).images, pub.images.slice(0,1));
  assert.equal(p.images[0], photo);
  assert.deepEqual(toPublicProperty({...p,photoWatermark:false}).images,sources);
  assert.deepEqual(toPublicProperty({images:sources}).images,sources);
  assert.equal(displayPhoto('/logo.svg', true), '/logo.svg');
});

test('Transfert vidéo : format et taille validés avant envoi', () => {
  for (const ext of ['MP4','mov','webm']) assert.equal(videoFileError('visite.'+ext, VIDEO_MAX_BYTES),null);
  for (const size of [0, -1, NaN, VIDEO_MAX_BYTES+1]) assert.ok(videoFileError('bien.mp4',size));
  assert.ok(videoFileError('visite.mp4.pdf',100));
});

test('Le lecteur natif accepte les imports et conserve les intégrations historiques', () => {
  for(const ext of ['mov','mp4','webm']) assert.equal(uploadedVideoSrc(clip+'.'+ext),clip.replace('/upload/','/upload/vc_h264,ac_aac/')+'.mp4');
  for(const url of [undefined,'https://youtu.be/abcd',clip+'.exe',clip.replace('/visites/','/autre/')+'.mp4']) assert.equal(uploadedVideoSrc(url),null);
});
