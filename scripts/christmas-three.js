// Serve the pinned module from the same origin as the animation.
const fs = require('node:fs')
const path = require('node:path')
const build = path.dirname(require.resolve('three'))
hexo.extend.generator.register('christmas-three', () => [
  {path:'christmas/three.js', data:() => fs.createReadStream(path.join(build,'three.module.min.js'))},
  {path:'christmas/three-license.txt', data:() => fs.createReadStream(path.join(build,'../LICENSE'))}
])
