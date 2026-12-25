#import "../lib/data.wgsl"

struct PostPsxUniforms {
	fog_start: f32,
	fog_end: f32,
	fog_color: vec4f,
	glow_samples: f32,
	glow_step: f32,
	glow_radius: f32,
	glow_strength: f32,
}

@group(0) @binding(0) var<uniform> u_base: PostBaseUniforms;
@group(0) @binding(1) var<uniform> u_psx: PostPsxUniforms;

@group(1) @binding(0) var t_sampler: sampler;
@group(1) @binding(1) var t_sampler_direct: sampler;

@group(2) @binding(0) var fb_color: texture_storage_2d<rgba8unorm, read>;
@group(2) @binding(1) var fb_pos_depth: texture_storage_2d<rgba32float, read>;
@group(2) @binding(2) var fb_normal_mask: texture_storage_2d<rgba8unorm, read>;

@fragment 
fn main(in: FragmentIn) -> @location(0) vec4f {
	_ = t_sampler;
	_ = t_sampler_direct;
	_ = u_base.time;
	let pixel = vec2i(in.screen.xy);
	var data = decodeFbData(pixel, fb_color, fb_pos_depth, fb_normal_mask);

	var fog_factor = 1.0 - ((u_psx.fog_end - data.depth) / (u_psx.fog_end - u_psx.fog_start));
	let fog_color = vec4f(0.3, 0.3, 0.3, 1.0);
	if (data.mask == 255) {
		fog_factor /= 2.5;
	}
	data.color = mix(data.color, u_psx.fog_color, clamp(fog_factor, 0.0, 1.0));

	let GLOW_SAMPLES = i32(u_psx.glow_samples);
	let GLOW_STEP = i32(u_psx.glow_step);
	let GLOW_RADIUS = u_psx.glow_radius;
	let GLOW_STRENGTH = u_psx.glow_strength;
	var glow_fog_factor = 0.0;
	var glow_radius = 0.0;
	var glow_color = vec4f(0.0);
	var glow_distance = 0.0;
	for (var i = -GLOW_SAMPLES; i <= GLOW_SAMPLES; i += GLOW_STEP) {
		for (var j = -GLOW_SAMPLES; j <= GLOW_SAMPLES; j += GLOW_STEP) {
			let r = sqrt(f32(i*i + j*j));
			var d = decodeFbData(pixel + vec2i(i, j), fb_color, fb_pos_depth, fb_normal_mask);
			if (d.mask == 255 && r <= GLOW_RADIUS) {
				let glow_radius_new = max(GLOW_RADIUS - r, 0.0) / GLOW_RADIUS;
				if (glow_radius_new > glow_radius) {
					glow_radius = glow_radius_new;
					glow_color = d.color;
					glow_distance = d.depth;
				}
			}
		}
	}
	
	glow_fog_factor = 1.0 - ((u_psx.fog_end - glow_distance) / (u_psx.fog_end - u_psx.fog_start));
	if (glow_fog_factor > 1.0) {
		glow_fog_factor = max(1.0 - ((glow_distance - u_psx.fog_end) / (u_psx.fog_end - u_psx.fog_start)), 0.3);
	}
	data.color = mix(data.color, glow_color, clamp(glow_fog_factor, 0.0, 1.0) * glow_radius * GLOW_STRENGTH);

	let dither_matrix = mat4x4f(
		-4, 2, -3, 3, 
		0, -2, 1, -1, 
		-3, 3, -4, 2, 
		1, -1, 0, -2
	);
	let dither_value = dither_matrix[pixel.x % 4][pixel.y % 4];
	let quantized_color = vec4f(vec4u(data.color * 255.0 + dither_value) / 8) / 31.0;
	data.color = quantized_color;

	return data.color;
}
