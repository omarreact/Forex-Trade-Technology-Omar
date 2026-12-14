<?php
/**
 * Keeps the page structure of the HTML site on the front end.
 *
 * WordPress wraps the header and footer template parts and the page content in extra <div> elements. The HTML
 * site has none, and its CSS and JS depend on that: a sticky header only sticks when its parent is the page, and
 * scripts look for sections that are direct children of <main>. So those wrappers are left out on the site.
 * The block editor is not affected.
 *
 * @package forex-trade-technology
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The HTML inside the outermost element of $html.
 *
 * @param string $html Block output.
 * @return string
 */
function fgl_unwrap( $html ) {
	if ( preg_match( '/\A\s*<(div|main|header|footer|section)\b[^>]*>(.*)<\/\1>\s*\z/s', $html, $m ) ) {
		return $m[2];
	}
	return $html;
}

add_filter( 'render_block_core/template-part', function ( $html ) {
	return is_admin() ? $html : fgl_unwrap( $html );
} );

add_filter( 'render_block_core/post-content', function ( $html ) {
	return is_admin() ? $html : fgl_unwrap( $html );
} );

/**
 * WordPress runs the whole page template (header and footer included) through the same filters as post content:
 * curly quotes and dashes, and extra image attributes. inc/no-wp-css.php turns them off for the content; these
 * turn them off for the template too, so the header and footer are printed exactly as stored.
 */
add_action( 'template_redirect', function () {
	add_filter( 'run_wptexturize', '__return_false' );
	add_filter( 'wp_lazy_loading_enabled', '__return_false' );
	add_filter( 'wp_img_tag_add_decoding_attr', '__return_false' );
	add_filter( 'wp_img_tag_add_loading_optimization_attrs', '__return_false' );
	add_filter( 'wp_img_tag_add_width_and_height_attr', '__return_false' );
	add_filter( 'wp_img_tag_add_srcset_and_sizes_attr', '__return_false' );
	add_filter( 'wp_img_tag_add_auto_sizes', '__return_false' );
	add_filter( 'wp_iframe_tag_add_loading_attr', '__return_false' );
	add_filter( 'wp_get_loading_optimization_attributes', '__return_empty_array' );
} );
