#import "../lib/data.wgsl"

@group(0) @binding(0) var<uniform> u_global: GlobalUniforms;
@group(0) @binding(1) var<uniform> u_object: ObjectUniforms;

@group(1) @binding(0) var t_sampler: sampler;
@group(1) @binding(1) var t_sampler_direct: sampler;

@vertex 
fn main(in: VertexIn, @builtin(vertex_index) vi: u32) -> VertexOut {
	_ = t_sampler;
	_ = t_sampler_direct;

	var out: VertexOut;
	out.ndc = u_global.projection * u_global.view * u_object.model * vec4f(in.pos, 1.0);
	out.pos = (u_object.model * vec4f(in.pos, 1.0)).xyz;
	out.normal = normalize((u_object.normal * vec4f(in.normal, 0.0)).xyz);
	out.color = in.color * u_object.color * out.ndc.w;
	out.uv = vec2f(in.uv.x, 1.0 - in.uv.y) * u_object.uv_scale * out.ndc.w;
	out.tangent = normalize((u_object.normal * vec4f(in.tangent, 0.0)).xyz);

	var rounded_ndc: vec2f = (round((out.ndc.xy / out.ndc.w) * (u_global.resolution / 2)) / (u_global.resolution / 2)) * out.ndc.w;
	out.ndc = vec4f(rounded_ndc, out.ndc.z, out.ndc.w);
	out.w = out.ndc.w;

	var bary = vec3f(0.0);
	bary[vi % 3] = 1.0;
	out.bary = bary;

	out.shadow_space = u_global.shadow_transform * u_object.model * vec4f(in.pos, 1.0);

	return out;
}
