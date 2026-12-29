silly engine for cool scenes and per object shader stages c:

## running
`pnpm run dev` /
`pnpm run build && pnpm run preview`

## adding a new scene
- create class extending `Scene` in `src/scenes/`
- add name and constructor to `src/gui/constants.ts` to add to dropdown

## adding a new shader
- create `*.{vert|frag}.wgsl` in `public/shaders/{post|world}/`
- create class extending `Uniforms` in `src/uniforms.ts` if needed
- add path and related uniforms, textures to `src/gui/constants.ts` to add to gui dropdown

## adding a new asset
- place in `public/{fonts|meshes|textures}/`
- add path to `src/gui/constants.ts` to add to gui validation

## todo

- engine
    - [x] webgpu setup, render loop
    - [x] camera movement, action input
    - [x] phong shading
    - [x] asset loading
    - [x] obj parsing
    - [ ] triangulate non-convex ngons
    - [x] vector math helpers, matrix transforms
    - [x] postprocessing pipeline
    - [x] world framebuffers (color, posDepth, normalMask)
    - [x] webgpu support warnings
    - [x] per object shader stages, uniforms
    - [x] scene init and update
    - [x] object tags
    - [x] scene switching
    - [x] gui
    - [x] postprocessing override
    - [x] mobile input
    - [x] shader import directive
    - [x] shader reusable functions
    - [x] scene query param
    - [x] horizontal collision
    - [ ] vertical collision, gravity
    - [x] generate collider from mesh
    - [x] bboxes for rough pass
    - [x] triggers
    - [x] transparency
    - [x] z index
    - [x] cull mode override
    - [x] fov slider
    - [x] profiler
    - [x] split uniform bindgroups
    - [x] reverse depth buffer
    - [x] interact
    - [x] split camera and player logic
    - [x] auto zsort
    - [x] shadow mapping, reusing world pipeline
    - [ ] shadow mapping, with dedicated depth-only pipeline and decoupled shadowmap resolution
    - [x] asset path type safety
    - [x] procedural assets
    - [x] text mesh generation
    - [x] dynamic asset objects
    - [ ] renderer overhaul, abstract render passes and standardize bindgroup layouts
    - [ ] declare render passes in scene?
    - [ ] performance optimization
    - [x] render to world texture
    - [ ] sound sources, audio playback
    - [x] material abstraction, named pbr textures
    - [x] fix use after destroy
    - [x] multiple cameras, render to world texture
    - [x] rework: assets available from scene
    - [ ] gltf parser
    - [ ] animations
    - [ ] animated textures
    - [ ] separate combined and postprocess pass
    - [x] declare editable params and expose per object uniform values
- scenes
    - [x] museum (wip), general tests and mini scenes
    - [x] psx pier, affine texture mapping
    - [x] psx field, infinite terrain
    - [x] brutal, wavefunction collapse tile maze
    - [x] debug scenes (wip), small tests for each feature
    - [ ] cell, shadow map in fixed area, light flicker
    - [ ] echo maze, navigate with sonar pings
    - [ ] forest, procedural mesh gen
    - [ ] lake, screenspace reflections
    - [ ] tree, multiple shaders overlaid using portals
    - [ ] something with high effort assets
    - [ ] dreams, connected small scenes via portals
- shaders
    - vert
        - [x] base
        - [x] instancing
        - [x] psx coordinate transform
        - [x] psx instanced
        - [x] glitch
        - [x] explode
        - [x] ripple
        - [ ] float precision
    - frag
        - [x] base
        - [x] textured
        - [x] phong
        - [x] psx affine mapping
        - [x] worldspace rainbow
        - [x] screenspace rainbow
        - [x] skybox
        - [x] raytraced spheres
        - [x] frag stage wireframe, barycentric coords
        - [ ] cel shading
        - [x] phong with shadowmap
        - [x] phong with normalmap, tangent space transform
        - [x] phong with normalmap, roughness, specular
        - [ ] phong with multiple pointlights
        - [ ] phong with pbr
        - [x] portals, draw camera texture with uv offset
    - post
        - [x] framebuffers
        - [x] psx fog, dither matrix, glow
        - [x] noise
        - [x] echo
        - [x] dither noise texture
        - [x] dither ascii chars
        - [x] outline
        - [x] ambient occlusion
        - [ ] stencil
        - [ ] palette mapping
        - [ ] warp
        - [ ] screenspace reflections
        - [ ] chromatic aberration
        - [x] crt

