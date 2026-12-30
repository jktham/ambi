#import "../lib/data.wgsl"

@group(0) @binding(0) var<uniform> u_global: GlobalUniforms;
@group(0) @binding(1) var<uniform> u_object: ObjectUniforms;

@group(2) @binding(0) var t_sampler: sampler;
@group(2) @binding(1) var t_sampler_direct: sampler;
@group(2) @binding(2) var t_color: texture_2d<f32>;

@fragment 
fn main(in: FragmentIn) -> FragmentOut {
	_ = t_sampler;
	_ = t_sampler_direct;
	_ = t_color;

	let speed = select(u_object.frag_config.x, 1.0, u_object.frag_config.x == 0.0);

	let px = in.screen.xy - 0.5; // [0, resolution)
	let uv = px / u_global.resolution; // [0, 1)
	
	let t = u_global.time * speed;
	let rainbow = vec4f(abs(sin(uv.x*3 + t*3)), abs(cos(uv.x*3 + t*1))*abs(cos(uv.y*3 + t*-1)), abs(sin(uv.y*3 + t*2)), 1.0);

	var data: FbData;
	data.color = rainbow * in.color;
	data.pos = in.pos;
	data.depth = length(u_global.view_pos - in.pos);
	data.normal = in.normal;
	data.mask = u32(u_object.mask);

	decideDiscard(data.color, data.pos, data.normal, u_global.view_pos, u_object.cull);
	return encodeFbData(data);
}
