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
import type { Assets, MeshLabel, ShaderPath, TextureLabel } from "../assets/assets";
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
    "post/fb_color.frag.wgsl",
    "post/fb_depth.frag.wgsl",
    "post/fb_mask.frag.wgsl",
    "post/fb_normal.frag.wgsl",
    "post/fb_pos.frag.wgsl",
    "post/ascii.frag.wgsl",
    "post/crt.frag.wgsl",
    "post/dither.frag.wgsl",
    "post/echo.frag.wgsl",
    "post/invert.frag.wgsl",
    "post/noise.frag.wgsl",
    "post/outline.frag.wgsl",
    "post/psx.frag.wgsl",
    "post/psx_fog.frag.wgsl",
    "post/quad.vert.wgsl",
    "post/ssao.frag.wgsl",
    "post/test.frag.wgsl",
    "world/base.frag.wgsl",
    "world/base.vert.wgsl",
    "world/explode.vert.wgsl",
    "world/glitch.vert.wgsl",
    "world/instanced.vert.wgsl",
    "world/noise.frag.wgsl",
    "world/phong.frag.wgsl",
    "world/phong_material.frag.wgsl",
    "world/phong_shadow.frag.wgsl",
    "world/portal.frag.wgsl",
    "world/psx.frag.wgsl",
    "world/psx.vert.wgsl",
    "world/psx_instanced.vert.wgsl",
    "world/pulse.frag.wgsl",
    "world/px_frame.frag.wgsl",
    "world/px_rainbow.frag.wgsl",
    "world/rainbow.frag.wgsl",
    "world/rayspheres.frag.wgsl",
    "world/ripple.vert.wgsl",
    "world/skybox.frag.wgsl",
    "world/test.frag.wgsl",
    "world/wireframe.frag.wgsl",
    "world/displacement.vert.wgsl",
    "world/tangent.frag.wgsl",
    "world/normal.frag.wgsl",
    "world/pos.frag.wgsl",
    "world/uv.frag.wgsl",
];

export const meshes: MeshLabel[] = [
    "cube.obj",
    "error.obj",
    "gimbal.obj",
    "grid.obj",
    "icosphere.obj",
    "monke.obj",
    "monkesmooth.obj",
    "quad.json",
    "quad.obj",
    "quad_v.obj",
    "test_mat.obj",
    "torus.obj",
    "triangle.json",
    "uvsphere.obj",
    "brutal/building.obj",
    "brutal/floor.obj",
    "brutal/tiles/path_cross.obj",
    "brutal/tiles/path_end.obj",
    "brutal/tiles/path_fork.obj",
    "brutal/tiles/path_straight.obj",
    "brutal/tiles/path_turn.obj",
    "brutal/tiles/plaza.obj",
    "brutal/tiles/tower.obj",
    "field/grass.obj",
    "field/ground.obj",
    "museum/monke_lod0.obj",
    "museum/monke_lod1.obj",
    "museum/monke_lod2.obj",
    "museum/monke_lod3.obj",
    "museum/monke_lod4.obj",
    "museum/monke_lod5.obj",
    "museum/monke_lod6.obj",
    "museum/pillar.obj",
    "museum/portal_frame.obj",
    "museum/portal_h.obj",
    "museum/portal_v.obj",
    "museum/room.obj",
    "museum/tree.obj",
    "museum/tree_collider.obj",
    "museum/tunnel.obj",
    "museum/wall.obj",
    "pier/collider.obj",
    "pier/ground.obj",
    "pier/lantern.obj",
    "pier/lantern_chain.obj",
    "pier/lantern_holder.obj",
    "pier/lantern_post.obj",
    "pier/pier.obj",
    "pier/schilf.obj",
    "pier/snow.obj",
    "pier/tree_stem.obj",
    "pier/tree_top.obj",
    "pier/water.obj",

    ":{dynamic}",
];

export const textures: TextureLabel[] = [
    "default.json",
    "default.png",
    "error.png",
    "house.jpg",
    "test_roughness.png",
    "test_specular.png",
    "test_trans.png",
    "test_trans2.png",
    "chars/ascii_7x7x8.png",
    "colors/black.png",
    "colors/blue.png",
    "colors/gray.png",
    "colors/green.png",
    "colors/red.png",
    "colors/white.png",
    "fonts/arial.png",
    "fonts/arial_outline.png",
    "fonts/noto.png",
    "fonts/noto_outline.png",
    "materials/brick.jpg",
    "materials/brick_normal.jpg",
    "materials/brick_roughness.jpg",
    "materials/brick_specular.jpg",
    "materials/concrete.jpg",
    "materials/cracked.jpg",
    "materials/ground.jpg",
    "materials/leaves.jpg",
    "materials/metal.jpg",
    "materials/snow.jpg",
    "materials/wood.jpg",
    "noise/blue_0.png",
    "noise/blue_1.png",
    "noise/perlin_0.png",
    "noise/perlin_1.png",
    "noise/white_0.png",
    "noise/white_1.png",
    "skybox/desert_stars.jpg",
    "skybox/pure_clear.jpg",
    "skybox/pure_clouds.jpg",
    "skybox/pure_cloudy.jpg",
    "skybox/pure_stars.jpg",

    ":{dynamic}",
    "$framebuffer",
    "$shadowmap",
    "$portal_{n}" as TextureLabel,
];


/** required default assets for each shader, compatible uniforms and textures (in binding order, starting after the samplers) */
export const shaderAssets: Map<ShaderPath, [new () => Uniforms, TextureLabel[]]> = new Map<ShaderPath, [new () => Uniforms, TextureLabel[]]>([
    // post
    ["post/fb_color.frag.wgsl", [Uniforms, []]],
    ["post/fb_depth.frag.wgsl", [Uniforms, []]],
    ["post/fb_mask.frag.wgsl", [Uniforms, []]],
    ["post/fb_normal.frag.wgsl", [Uniforms, []]],
    ["post/fb_pos.frag.wgsl", [Uniforms, []]],
    ["post/quad.vert.wgsl", [Uniforms, []]],
    ["post/ascii.frag.wgsl", [PostAsciiUniforms, ["chars/ascii_7x7x8.png"]]],
    ["post/crt.frag.wgsl", [PostCrtUniforms, []]],
    ["post/dither.frag.wgsl", [PostDitherUniforms, ["noise/blue_0.png"]]],
    ["post/echo.frag.wgsl", [PostEchoUniforms, []]],
    ["post/invert.frag.wgsl", [Uniforms, []]],
    ["post/noise.frag.wgsl", [Uniforms, []]],
    ["post/outline.frag.wgsl", [PostOutlineUniforms, []]],
    ["post/psx_fog.frag.wgsl", [PostPsxFogUniforms, []]],
    ["post/psx.frag.wgsl", [Uniforms, []]],
    ["post/ssao.frag.wgsl", [PostSsaoUniforms, ["noise/blue_0.png"]]],
    ["post/test.frag.wgsl", [Uniforms, ["house.jpg"]]],

    // world vert
    ["world/base.vert.wgsl", [Uniforms, []]],
    ["world/explode.vert.wgsl", [Uniforms, []]],
    ["world/glitch.vert.wgsl", [Uniforms, []]],
    ["world/instanced.vert.wgsl", [InstancedUniforms, []]],
    ["world/psx_instanced.vert.wgsl", [InstancedUniforms, []]],
    ["world/psx.vert.wgsl", [Uniforms, []]],
    ["world/ripple.vert.wgsl", [Uniforms, []]],
    ["world/displacement.vert.wgsl", [Uniforms, ["default.png"]]],

    // world frag
    ["world/base.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/cel.frag.wgsl", [PhongUniforms, ["default.png"]]],
    ["world/noise.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/phong.frag.wgsl", [PhongUniforms, ["default.png"]]],
    ["world/phong_material.frag.wgsl", [PhongUniforms, ["default.png", "colors/blue.png", "colors/gray.png", "colors/gray.png"]]],
    ["world/phong_shadow.frag.wgsl", [PhongUniforms, ["default.png", "$shadowmap"]]],
    ["world/portal.frag.wgsl", [Uniforms, ["$portal_0"]]],
    ["world/psx.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/pulse.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/px_frame.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/px_rainbow.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/rainbow.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/rayspheres.frag.wgsl", [RayspheresUniforms, ["default.png"]]],
    ["world/skybox.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/test.frag.wgsl", [Uniforms, ["default.png", "default.png"]]],
    ["world/wireframe.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/tangent.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/normal.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/pos.frag.wgsl", [Uniforms, ["default.png"]]],
    ["world/uv.frag.wgsl", [Uniforms, ["default.png"]]],
]);
