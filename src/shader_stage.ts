import type { BuiltinTextureLabel, Shader, ShaderPath, Texture, TexturePath } from "./assets";
import type { Params } from "./params";
import { defaultFragShader, defaultPostShader, defaultTexture, defaultVertShader } from "./raw_assets";
import { InstancedUniforms, PhongUniforms, PostAsciiUniforms, PostCrtUniforms, PostDitherUniforms, PostEchoUniforms, PostOutlineUniforms, PostPsxFogUniforms, PostSsaoUniforms, RayspheresUniforms, Uniforms } from "./uniforms";
import { Vec4 } from "./vec";

export type StageType = "vert" | "frag" | "post";

export type VertShaderStage = {
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    params: Params;
};

export type FragShaderStage = {
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    textures: (Texture | BuiltinTextureLabel)[];
    params: Params;
};

export type PostShaderStage = {
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    textures: Texture[];
    params: Params;
};

export function getDefaultVertShaderStage(): VertShaderStage {
    return {
        type: "vert",
        shader: defaultVertShader,
        uniforms: new Uniforms(),
        config: new Vec4(),
        params: new Map([
            ["shader", "shader"],
            ["config", "vec4"],
        ]),
    };
}

export function getDefaultFragShaderStage(): FragShaderStage {
    return {
        type: "frag",
        shader: defaultFragShader,
        uniforms: new Uniforms(),
        config: new Vec4(),
        textures: [defaultTexture],
        params: new Map([
            ["shader", "shader"],
            ["config", "vec4"],
            ["textures", "texture[]"],
        ]),
    };
}

export function getDefaultPostShaderStage(): PostShaderStage {
    return {
        type: "post",
        shader: defaultPostShader,
        uniforms: new Uniforms(),
        config: new Vec4(),
        textures: [],
        params: new Map([
            ["shader", "shader"],
            ["config", "vec4"],
            ["textures", "texture[]"],
        ]),
    };
}

/** required default assets for each shader, compatible uniforms and textures (in binding order, starting after the samplers) */
export const shaderMap: Map<ShaderPath, [new () => Uniforms, (TexturePath | BuiltinTextureLabel)[]]> = new Map<ShaderPath, [new () => Uniforms, (TexturePath | BuiltinTextureLabel)[]]>([
    // post
    ["post/quad.vert.wgsl", [Uniforms, []]],
    ["post/ascii.frag.wgsl", [PostAsciiUniforms, ["chars/ascii_7x7x8.png"]]],
    ["post/crt.frag.wgsl", [PostCrtUniforms, []]],
    ["post/dither.frag.wgsl", [PostDitherUniforms, ["noise/blue_0.png"]]],
    ["post/echo.frag.wgsl", [PostEchoUniforms, []]],
    ["post/fb_color.frag.wgsl", [Uniforms, []]],
    ["post/fb_depth.frag.wgsl", [Uniforms, []]],
    ["post/fb_mask.frag.wgsl", [Uniforms, []]],
    ["post/fb_normal.frag.wgsl", [Uniforms, []]],
    ["post/fb_pos.frag.wgsl", [Uniforms, []]],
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
]);
