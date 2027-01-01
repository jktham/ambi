import { Scene } from "../game/scene";
import { PierScene } from "../scenes/pier";
import { BrutalScene } from "../scenes/brutal";
import { MuseumScene } from "../scenes/museum";
import { FieldScene } from "../scenes/field";
import { DebugObjectScene } from "../scenes/dbg_object";
import { DebugDitherScene } from "../scenes/dbg_dither";
import { DebugOutlineScene } from "../scenes/dbg_outline";
import { DebugTransparencyScene } from "../scenes/dbg_transparency";
import { EchoScene } from "../scenes/echo";
import { DebugPixelScene } from "../scenes/dbg_pixel";
import { DebugTriggersScene } from "../scenes/dbg_triggers";
import { DebugShadowsScene } from "../scenes/dbg_shadows";
import { DebugMaterialScene } from "../scenes/dbg_material";
import type { Assets, MeshPath, ShaderPath, TexturePath } from "../assets/assets";
import { DebugRotationScene } from "../scenes/dbg_rotation";
import { DebugErrorScene } from "../scenes/dbg_error";
import { DebugLightingScene } from "../scenes/dbg_lighting";
import { DebugDynamicScene } from "../scenes/dbg_dynamic";
import { DebugPortalsScene } from "../scenes/dbg_portals";
import { DebugTextScene } from "../scenes/dbg_text";
import { DebugReloadScene } from "../scenes/dbg_reload";
import { Uniforms, PostAsciiUniforms, PostCrtUniforms, PostDitherUniforms, PostEchoUniforms, PostOutlineUniforms, PostPsxFogUniforms, PostSsaoUniforms, InstancedUniforms, PhongUniforms, RayspheresUniforms } from "../render/uniforms";
import { DebugDisplacementScene } from "../scenes/dbg_displacement";
import { DebugGravityScene } from "../scenes/dbg_gravity";
import { DebugGltfScene } from "../scenes/dbg_gltf";

/** <name, Scene> */
export const scenes: Map<string, new () => Scene> = new Map([
	["none", Scene],
	["museum", MuseumScene],
	["pier", PierScene],
	["brutal", BrutalScene],
	["field", FieldScene],
	["echo", EchoScene],
	["dbg_object", DebugObjectScene],
	["dbg_dither", DebugDitherScene],
	["dbg_outline", DebugOutlineScene],
	["dbg_transparency", DebugTransparencyScene],
	["dbg_pixel", DebugPixelScene],
	["dbg_triggers", DebugTriggersScene],
	["dbg_rotation", DebugRotationScene],
	["dbg_shadows", DebugShadowsScene],
	["dbg_material", DebugMaterialScene],
	["dbg_error", DebugErrorScene],
	["dbg_lighting", DebugLightingScene],
	["dbg_dynamic", DebugDynamicScene],
	["dbg_text", DebugTextScene],
	["dbg_portals", DebugPortalsScene],
	["dbg_reload", DebugReloadScene],
	["dbg_displacement", DebugDisplacementScene],
	["dbg_gravity", DebugGravityScene],
	["dbg_gltf", DebugGltfScene],
]);

export async function instantiateScene(name: string, assets: Assets): Promise<Scene> {
	let scene = scenes.get(name);
	if (scene == undefined) {
		console.error("no scene called " + name);
		let s = new Scene();
		await s.constructorAsync(assets);
		return s;
	}
    let s = new scene();
    await s.constructorAsync(assets);
    return s;
}

export const resolutionPresets: Map<string, string> = new Map([
	["divine", "1x1"],
	["yum", "32x18"],
	["crusty", "96x54"],
	["psx", "320x180"],
	["mid", "960x540"],
	["hd", "1920x1080"],
	["4k", "3840x2160"],
]);

export const shaders: ShaderPath[] = [
    "shaders/post/fb_color.frag.wgsl",
    "shaders/post/fb_depth.frag.wgsl",
    "shaders/post/fb_mask.frag.wgsl",
    "shaders/post/fb_normal.frag.wgsl",
    "shaders/post/fb_pos.frag.wgsl",
    "shaders/post/ascii.frag.wgsl",
    "shaders/post/crt.frag.wgsl",
    "shaders/post/dither.frag.wgsl",
    "shaders/post/echo.frag.wgsl",
    "shaders/post/invert.frag.wgsl",
    "shaders/post/noise.frag.wgsl",
    "shaders/post/outline.frag.wgsl",
    "shaders/post/psx.frag.wgsl",
    "shaders/post/psx_fog.frag.wgsl",
    "shaders/post/quad.vert.wgsl",
    "shaders/post/ssao.frag.wgsl",
    "shaders/post/test.frag.wgsl",
    "shaders/world/base.frag.wgsl",
    "shaders/world/base.vert.wgsl",
    "shaders/world/explode.vert.wgsl",
    "shaders/world/glitch.vert.wgsl",
    "shaders/world/instanced.vert.wgsl",
    "shaders/world/noise.frag.wgsl",
    "shaders/world/phong.frag.wgsl",
    "shaders/world/phong_material.frag.wgsl",
    "shaders/world/phong_shadow.frag.wgsl",
    "shaders/world/portal.frag.wgsl",
    "shaders/world/psx.frag.wgsl",
    "shaders/world/psx.vert.wgsl",
    "shaders/world/psx_instanced.vert.wgsl",
    "shaders/world/pulse.frag.wgsl",
    "shaders/world/px_frame.frag.wgsl",
    "shaders/world/px_rainbow.frag.wgsl",
    "shaders/world/rainbow.frag.wgsl",
    "shaders/world/rayspheres.frag.wgsl",
    "shaders/world/ripple.vert.wgsl",
    "shaders/world/skybox.frag.wgsl",
    "shaders/world/test.frag.wgsl",
    "shaders/world/wireframe.frag.wgsl",
    "shaders/world/displacement.vert.wgsl",
    "shaders/world/tangent.frag.wgsl",
    "shaders/world/normal.frag.wgsl",
    "shaders/world/pos.frag.wgsl",
    "shaders/world/uv.frag.wgsl",
];

export const meshes: MeshPath[] = [
    "meshes/cube.obj",
    "meshes/error.obj",
    "meshes/gimbal.obj",
    "meshes/grid.obj",
    "meshes/icosphere.obj",
    "meshes/monke.obj",
    "meshes/monkesmooth.obj",
    "meshes/quad.json",
    "meshes/quad.obj",
    "meshes/quad_v.obj",
    "meshes/test_mat.obj",
    "meshes/torus.obj",
    "meshes/triangle.json",
    "meshes/uvsphere.obj",
    "meshes/brutal/building.obj",
    "meshes/brutal/floor.obj",
    "meshes/brutal/tiles/path_cross.obj",
    "meshes/brutal/tiles/path_end.obj",
    "meshes/brutal/tiles/path_fork.obj",
    "meshes/brutal/tiles/path_straight.obj",
    "meshes/brutal/tiles/path_turn.obj",
    "meshes/brutal/tiles/plaza.obj",
    "meshes/brutal/tiles/tower.obj",
    "meshes/field/grass.obj",
    "meshes/field/ground.obj",
    "meshes/museum/monke_lod0.obj",
    "meshes/museum/monke_lod1.obj",
    "meshes/museum/monke_lod2.obj",
    "meshes/museum/monke_lod3.obj",
    "meshes/museum/monke_lod4.obj",
    "meshes/museum/monke_lod5.obj",
    "meshes/museum/monke_lod6.obj",
    "meshes/museum/pillar.obj",
    "meshes/museum/portal_frame.obj",
    "meshes/museum/portal_h.obj",
    "meshes/museum/portal_v.obj",
    "meshes/museum/room.obj",
    "meshes/museum/tree.obj",
    "meshes/museum/tree_collider.obj",
    "meshes/museum/tunnel.obj",
    "meshes/museum/wall.obj",
    "meshes/pier/collider.obj",
    "meshes/pier/ground.obj",
    "meshes/pier/lantern.obj",
    "meshes/pier/lantern_chain.obj",
    "meshes/pier/lantern_holder.obj",
    "meshes/pier/lantern_post.obj",
    "meshes/pier/pier.obj",
    "meshes/pier/schilf.obj",
    "meshes/pier/snow.obj",
    "meshes/pier/tree_stem.obj",
    "meshes/pier/tree_top.obj",
    "meshes/pier/water.obj",

    ":{dynamic}",
];

export const textures: TexturePath[] = [
    "textures/default.json",
    "textures/default.png",
    "textures/error.png",
    "textures/house.jpg",
    "textures/test_roughness.png",
    "textures/test_specular.png",
    "textures/test_trans.png",
    "textures/test_trans2.png",
    "textures/chars/ascii_7x7x8.png",
    "textures/colors/black.png",
    "textures/colors/blue.png",
    "textures/colors/gray.png",
    "textures/colors/green.png",
    "textures/colors/red.png",
    "textures/colors/white.png",
    "fonts/arial.png",
    "fonts/arial_outline.png",
    "fonts/noto.png",
    "fonts/noto_outline.png",
    "textures/materials/brick.jpg",
    "textures/materials/brick_normal.jpg",
    "textures/materials/brick_roughness.jpg",
    "textures/materials/brick_specular.jpg",
    "textures/materials/concrete.jpg",
    "textures/materials/cracked.jpg",
    "textures/materials/ground.jpg",
    "textures/materials/leaves.jpg",
    "textures/materials/metal.jpg",
    "textures/materials/snow.jpg",
    "textures/materials/wood.jpg",
    "textures/noise/blue_0.png",
    "textures/noise/blue_1.png",
    "textures/noise/perlin_0.png",
    "textures/noise/perlin_1.png",
    "textures/noise/white_0.png",
    "textures/noise/white_1.png",
    "textures/skybox/desert_stars.jpg",
    "textures/skybox/pure_clear.jpg",
    "textures/skybox/pure_clouds.jpg",
    "textures/skybox/pure_cloudy.jpg",
    "textures/skybox/pure_stars.jpg",

    ":{dynamic}",
    "$framebuffer",
    "$shadowmap",
    "$portal_{n}" as TexturePath,
];


/** required default assets for each shader, compatible uniforms and textures (in binding order, starting after the samplers) */
export const shaderAssets: Map<ShaderPath, [new () => Uniforms, TexturePath[]]> = new Map<ShaderPath, [new () => Uniforms, TexturePath[]]>([
    // post
    ["shaders/post/fb_color.frag.wgsl", [Uniforms, []]],
    ["shaders/post/fb_depth.frag.wgsl", [Uniforms, []]],
    ["shaders/post/fb_mask.frag.wgsl", [Uniforms, []]],
    ["shaders/post/fb_normal.frag.wgsl", [Uniforms, []]],
    ["shaders/post/fb_pos.frag.wgsl", [Uniforms, []]],
    ["shaders/post/quad.vert.wgsl", [Uniforms, []]],
    ["shaders/post/ascii.frag.wgsl", [PostAsciiUniforms, ["textures/chars/ascii_7x7x8.png"]]],
    ["shaders/post/crt.frag.wgsl", [PostCrtUniforms, []]],
    ["shaders/post/dither.frag.wgsl", [PostDitherUniforms, ["textures/noise/blue_0.png"]]],
    ["shaders/post/echo.frag.wgsl", [PostEchoUniforms, []]],
    ["shaders/post/invert.frag.wgsl", [Uniforms, []]],
    ["shaders/post/noise.frag.wgsl", [Uniforms, []]],
    ["shaders/post/outline.frag.wgsl", [PostOutlineUniforms, []]],
    ["shaders/post/psx_fog.frag.wgsl", [PostPsxFogUniforms, []]],
    ["shaders/post/psx.frag.wgsl", [Uniforms, []]],
    ["shaders/post/ssao.frag.wgsl", [PostSsaoUniforms, ["textures/noise/blue_0.png"]]],
    ["shaders/post/test.frag.wgsl", [Uniforms, ["textures/house.jpg"]]],

    // world vert
    ["shaders/world/base.vert.wgsl", [Uniforms, []]],
    ["shaders/world/explode.vert.wgsl", [Uniforms, []]],
    ["shaders/world/glitch.vert.wgsl", [Uniforms, []]],
    ["shaders/world/instanced.vert.wgsl", [InstancedUniforms, []]],
    ["shaders/world/psx_instanced.vert.wgsl", [InstancedUniforms, []]],
    ["shaders/world/psx.vert.wgsl", [Uniforms, []]],
    ["shaders/world/ripple.vert.wgsl", [Uniforms, []]],
    ["shaders/world/displacement.vert.wgsl", [Uniforms, ["textures/default.png"]]],

    // world frag
    ["shaders/world/base.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/cel.frag.wgsl", [PhongUniforms, ["textures/default.png"]]],
    ["shaders/world/noise.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/phong.frag.wgsl", [PhongUniforms, ["textures/default.png"]]],
    ["shaders/world/phong_material.frag.wgsl", [PhongUniforms, ["textures/default.png", "textures/colors/blue.png", "textures/colors/gray.png", "textures/colors/gray.png"]]],
    ["shaders/world/phong_shadow.frag.wgsl", [PhongUniforms, ["textures/default.png", "$shadowmap"]]],
    ["shaders/world/portal.frag.wgsl", [Uniforms, ["$portal_0"]]],
    ["shaders/world/psx.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/pulse.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/px_frame.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/px_rainbow.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/rainbow.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/rayspheres.frag.wgsl", [RayspheresUniforms, ["textures/default.png"]]],
    ["shaders/world/skybox.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/test.frag.wgsl", [Uniforms, ["textures/default.png", "textures/default.png"]]],
    ["shaders/world/wireframe.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/tangent.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/normal.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/pos.frag.wgsl", [Uniforms, ["textures/default.png"]]],
    ["shaders/world/uv.frag.wgsl", [Uniforms, ["textures/default.png"]]],
]);
