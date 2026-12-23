#import "../lib/data.wgsl"

struct Instance {
	model: mat4x4f,
	normal: mat4x4f,
}

struct InstancedUniforms {
	instance_count: i32,
	instances: array<Instance>,
}

@group(0) @binding(0) var<uniform> u_global: GlobalUniforms;
@group(0) @binding(1) var<uniform> u_object: ObjectUniforms;
@group(0) @binding(2) var<storage, read> u_instanced: InstancedUniforms;

@group(1) @binding(0) var t_sampler: sampler;
@group(1) @binding(1) var t_sampler_direct: sampler;

@vertex 
fn main(in: VertexIn, @builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VertexOut {
	_ = t_sampler;
	_ = t_sampler_direct;

	let model = u_object.model * u_instanced.instances[ii].model; // not sure why this is left to right
	let normal = u_object.normal * u_instanced.instances[ii].normal;
	
	var out: VertexOut;
	out.ndc = u_global.projection * u_global.view * model * vec4f(in.pos, 1.0);
	out.pos = (model * vec4f(in.pos, 1.0)).xyz;
	out.normal = normalize((normal * vec4f(in.normal, 0.0)).xyz);
	out.color = in.color * u_object.color;
	out.uv = vec2f(in.uv.x, 1.0 - in.uv.y) * u_object.uv_scale;
	out.tangent = normalize((normal * vec4f(in.tangent, 0.0)).xyz);

	var bary = vec3f(0.0);
	bary[vi % 3] = 1.0;
	out.bary = bary;

	out.shadow_space = u_global.shadow_transform * model * vec4f(in.pos, 1.0);
	out.w = out.ndc.w;

	return out;
}
