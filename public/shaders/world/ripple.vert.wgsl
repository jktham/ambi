#import "../lib/data.wgsl"

@group(0) @binding(0) var<uniform> u_global: GlobalUniforms;
@group(0) @binding(1) var<uniform> u_object: ObjectUniforms;

@group(1) @binding(0) var t_sampler: sampler;
@group(1) @binding(1) var t_sampler_direct: sampler;

@vertex 
fn main(in: VertexIn, @builtin(vertex_index) vi: u32) -> VertexOut {
	_ = t_sampler;
	_ = t_sampler_direct;

	let amplitude = select(u_object.vert_config.x, 1.0, u_object.vert_config.x == 0.0);
	let speed = select(u_object.vert_config.y, 1.0, u_object.vert_config.y == 0.0);
	let scale = select(u_object.vert_config.z, 1.0, u_object.vert_config.z == 0.0);

	let uv = vec2f(in.uv.x, 1.0 - in.uv.y) * u_object.uv_scale;
	let pos = in.pos + in.normal * (sin((u_global.time * speed + length(uv) * scale) * 3.1415 * 2) * 0.5 + 0.5) * amplitude;

	var out: VertexOut;
	out.ndc = u_global.projection * u_global.view * u_object.model * vec4f(pos, 1.0);
	out.pos = (u_object.model * vec4f(pos, 1.0)).xyz;
	out.normal = normalize((u_object.normal * vec4f(in.normal, 0.0)).xyz); // incorrect normal
	out.color = in.color * u_object.color;
	out.uv = uv;
	out.tangent = normalize((u_object.normal * vec4f(in.tangent, 0.0)).xyz);

	var bary = vec3f(0.0);
	bary[vi % 3] = 1.0;
	out.bary = bary;

	out.shadow_space = u_global.shadow_transform * u_object.model * vec4f(pos, 1.0);
	out.w = out.ndc.w;

	return out;
}
