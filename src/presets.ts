import { Scene } from "./scene";
import { PierScene } from "./scenes/pier";
import { BrutalScene } from "./scenes/brutal";
import { MuseumScene } from "./scenes/museum";
import { FieldScene } from "./scenes/field";
import { DebugObjectScene } from "./scenes/dbg_object";
import { DebugDitherScene } from "./scenes/dbg_dither";
import { DebugOutlineScene } from "./scenes/dbg_outline";
import { DebugTransparencyScene } from "./scenes/dbg_transparency";
import { EchoScene } from "./scenes/echo";
import { PostAsciiUniforms, PostDitherUniforms, PostOutlineUniforms, PostPsxFogUniforms, PostSsaoUniforms, Uniforms } from "./uniforms";
import { DebugPixelScene } from "./scenes/dbg_pixel";
import { DebugTriggersScene } from "./scenes/dbg_triggers";
import { DebugShadowsScene } from "./scenes/dbg_shadows";
import { DebugMaterialScene } from "./scenes/dbg_material";
import type { FragShaderPath, TexturePath } from "./assets";
import { DebugRotationScene } from "./scenes/dbg_rotation";
import { DebugErrorScene } from "./scenes/dbg_error";
import { DebugLightingScene } from "./scenes/dbg_lighting";
import { DebugDynamicScene } from "./scenes/dbg_dynamic";
import { DebugPortalsScene } from "./scenes/dbg_portals";
import { DebugTextScene } from "./scenes/dbg_text";
import { DebugReloadScene } from "./scenes/dbg_reload";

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
]);

export function instantiateScene(name: string): Scene {
	let scene = scenes.get(name);
	if (scene == undefined) {
		console.error("no scene called " + name);
		return new Scene();
	}
	return new scene();
}

// <path, [uniforms constructor, textures]>
export const postShaders: Map<FragShaderPath | "scene", [Uniforms, TexturePath[]]> = new Map([
	["scene", [new Uniforms(), []]], // use scene default
	["post/fb_color.frag.wgsl", [new Uniforms(), []]],
	["post/fb_depth.frag.wgsl", [new Uniforms(), []]],
	["post/fb_normal.frag.wgsl", [new Uniforms(), []]],
	["post/fb_pos.frag.wgsl", [new Uniforms(), []]],
	["post/fb_mask.frag.wgsl", [new Uniforms(), []]],
	["post/invert.frag.wgsl", [new Uniforms(), []]],
	["post/psx_fog.frag.wgsl", [(() => {
		let u = new PostPsxFogUniforms(); 
		u.glow_samples = 3; 
		u.glow_radius = 3; 
		return u;
	})(), []]],
	["post/outline.frag.wgsl", [new PostOutlineUniforms(), []]],
	["post/ssao.frag.wgsl", [new PostSsaoUniforms(), ["noise/blue_0.png"]]],
	["post/noise.frag.wgsl", [new Uniforms(), []]],
	["post/dither.frag.wgsl", [new PostDitherUniforms(), ["noise/blue_0.png"]]],
	["post/ascii.frag.wgsl", [new PostAsciiUniforms(), ["chars/ascii_7x7x8.png"]]],
	["post/test.frag.wgsl", [new Uniforms(), ["house.jpg"]]],
]);

export const resolutionPresets: Map<string, string> = new Map([
	["divine", "1x1"],
	["yum", "32x18"],
	["crusty", "96x54"],
	["psx", "320x180"],
	["mid", "960x540"],
	["hd", "1920x1080"],
	["4k", "3840x2160"],
]);
