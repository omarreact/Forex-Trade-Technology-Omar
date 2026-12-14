<?php
/**
 * Keeps WordPress from changing the HTML site's design on the front end.
 *
 * - No WordPress CSS: block library, global styles (theme.json), layout and block-support CSS, emoji styles.
 * - No rewriting of the page HTML: curly quotes, smilies and extra image attributes are left out, so each
 *   Element block is printed exactly as it is stored.
 *
 * The block editor is not affected.
 *
 * @package forex-trade-technology
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_filter( 'should_load_separate_core_block_assets', '__return_false' );

add_action( 'init', function () {
	if ( is_admin() ) {
		return;
	}
	// Global styles (theme.json), block-support CSS and the skip link WordPress adds to block themes:
	// the HTML site has its own skip link.
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_global_styles' );
	remove_action( 'wp_footer', 'wp_enqueue_global_styles', 1 );
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_stored_styles' );
	remove_action( 'wp_footer', 'wp_enqueue_stored_styles', 1 );
	remove_action( 'wp_body_open', 'wp_global_styles_render_svg_filters' );
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_block_template_skip_link' );
	remove_action( 'wp_footer', 'the_block_template_skip_link' );
	remove_action( 'wp_head', 'wp_print_font_faces', 50 );
	remove_action( 'wp_head', 'wp_print_font_faces_from_style_variations', 50 );
	// Emoji script and styles.
	remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
	remove_action( 'wp_print_styles', 'print_emoji_styles' );
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_emoji_styles' );
	// Print the page HTML exactly as stored.
	remove_filter( 'the_content', 'wptexturize' );
	remove_filter( 'the_content', 'convert_smilies', 20 );
	remove_filter( 'the_content', 'wp_filter_content_tags', 12 );
	remove_filter( 'the_content', 'capital_P_dangit', 11 );
	add_filter( 'wp_img_tag_add_auto_sizes', '__return_false' );
} );

/** Remove any WordPress block stylesheet that is still queued (also ones added while blocks render). */
function fgl_dequeue_wp_styles() {
	if ( is_admin() ) {
		return;
	}
	$styles = wp_styles();
	foreach ( $styles->queue as $handle ) {
		if ( in_array( $handle, array( 'wp-block-library', 'wp-block-library-theme', 'classic-theme-styles', 'global-styles', 'core-block-supports', 'block-style-variation-styles', 'wp-emoji-styles', 'wp-img-auto-sizes-contain' ), true )
			|| 0 === strpos( $handle, 'wp-block-' ) ) {
			wp_dequeue_style( $handle );
		}
	}
}
add_action( 'wp_enqueue_scripts', 'fgl_dequeue_wp_styles', 100 );
add_action( 'wp_print_styles', 'fgl_dequeue_wp_styles', 0 );
add_action( 'wp_print_footer_scripts', 'fgl_dequeue_wp_styles', 0 );
