#import "../lib/data.wgsl"

@group(0) @binding(0) var<uniform> u_global: GlobalUniforms;
@group(0) @binding(1) var<uniform> u_object: ObjectUniforms;

@group(2) @binding(0) var t_sampler: sampler;
@group(2) @binding(1) var t_sampler_direct: sampler;
@group(2) @binding(2) var t_color: texture_2d<f32>;

@fragment 
fn main(in: FragmentIn) -> FragmentOut {
	_ = t_sampler_direct;

	let thickness = select(u_object.frag_config.x, 1.0, u_object.frag_config.x == 0.0);
	
	var data: FbData;
	data.color = in.color * textureSample(t_color, t_sampler, in.uv);
	data.pos = in.pos;
	data.depth = length(u_global.view_pos - in.pos);
	data.normal = in.normal;
	data.mask = u32(u_object.mask);

	data.color.a = step(0.5, 1 - edgeFactor(in.bary, thickness));

	decideDiscard(data.color, data.pos, data.normal, u_global.view_pos, u_object.cull);
	return encodeFbData(data);
}

fn edgeFactor(bary: vec3f, thickness: f32) -> f32 {
	let d = fwidth(bary);
	let a3 = smoothstep(vec3f(0.0), d * thickness, bary);
	return min(min(a3.x, a3.y), a3.z);
}
