#import "../lib/data.wgsl"
#import "../lib/lighting.wgsl"

@group(0) @binding(0) var<uniform> u_global: GlobalUniforms;
@group(0) @binding(1) var<uniform> u_object: ObjectUniforms;

@group(1) @binding(0) var t_sampler: sampler;
@group(1) @binding(1) var t_sampler_direct: sampler;
@group(1) @binding(2) var t_displacement: texture_2d<f32>;

@vertex
fn main(in: VertexIn, @builtin(vertex_index) vi: u32) -> VertexOut {
    _ = t_sampler_direct;

	let scale = u_object.vert_config.x;

    let uv = vec2f(in.uv.x, 1.0 - in.uv.y) * u_object.uv_scale;
    let disp = (textureSampleLevel(t_displacement, t_sampler, uv, 0.0).r - 0.5) * scale;
    let pos = in.pos + in.normal * disp;

	var out: VertexOut;
	out.ndc = u_global.projection * u_global.view * u_object.model * vec4f(pos, 1.0);
	out.pos = (u_object.model * vec4f(pos, 1.0)).xyz;
	out.normal = normalize((u_object.normal * vec4f(in.normal, 0.0)).xyz);
	out.color = in.color * u_object.color;
	out.uv = uv;
	out.tangent = normalize((u_object.normal * vec4f(in.tangent, 0.0)).xyz);

	var bary = vec3f(0.0);
	bary[vi % 3] = 1.0;
	out.bary = bary;

	out.shadow_space = u_global.shadow_transform * u_object.model * vec4f(in.pos, 1.0);
	out.w = out.ndc.w;

	return out;
}
