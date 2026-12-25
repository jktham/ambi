#import "../lib/data.wgsl"
#import "../lib/noise.wgsl"

@group(0) @binding(0) var<uniform> u_base: PostBaseUniforms;

@group(1) @binding(0) var t_sampler: sampler;
@group(1) @binding(1) var t_sampler_direct: sampler;

@group(2) @binding(0) var fb_color: texture_storage_2d<rgba8unorm, read>;
@group(2) @binding(1) var fb_pos_depth: texture_storage_2d<rgba32float, read>;
@group(2) @binding(2) var fb_normal_mask: texture_storage_2d<rgba8unorm, read>;

@fragment 
fn main(in: FragmentIn) -> @location(0) vec4f {
	_ = t_sampler;
	_ = t_sampler_direct;
	let pixel = vec2i(in.screen.xy);
	let data = decodeFbData(pixel, fb_color, fb_pos_depth, fb_normal_mask);
	var color = data.color;

	let seed = u_base.frame / 1000.0 % 10.0 + 1.0;
	let noise = gold_noise(vec2f(pixel) + 100.0, seed);
	if (noise > 0.9) {
		let center_dist = length(vec2f(pixel) / u_base.resolution - 0.5);
		color += noise * (1.0 - center_dist) * 0.3;
	}

	return color;
}
