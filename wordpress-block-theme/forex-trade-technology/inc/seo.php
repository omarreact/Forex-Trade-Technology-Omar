<?php
/**
 * Page titles and meta descriptions from the imported content.
 *
 * The importer stores them as page meta (fgl_seo_title, fgl_seo_description). Edit them in the page editor under
 * Options > Preferences > Panels > Custom fields. They are skipped when an SEO plugin is active, so the plugin stays
 * in charge.
 *
 * @package forex-trade-technology
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Whether a known SEO plugin handles titles and descriptions.
 */
function fgl_seo_plugin_active() {
	return defined( 'WPSEO_VERSION' ) || defined( 'RANK_MATH_VERSION' ) || defined( 'AIOSEO_VERSION' ) || defined( 'SEOPRESS_VERSION' ) || class_exists( 'The_SEO_Framework\Load' );
}

/**
 * Register the meta keys so they can be edited through the REST API and the editor.
 */
function fgl_register_seo_meta() {
	foreach ( array( 'fgl_seo_title', 'fgl_seo_description' ) as $key ) {
		register_post_meta( 'page', $key, array(
			'type'              => 'string',
			'single'            => true,
			'show_in_rest'      => true,
			'sanitize_callback' => 'sanitize_text_field',
			'auth_callback'     => function () {
				return current_user_can( 'edit_pages' );
			},
		) );
	}
}
add_action( 'init', 'fgl_register_seo_meta' );

/**
 * Document title.
 *
 * @param string $title Title from WordPress.
 */
function fgl_document_title( $title ) {
	if ( fgl_seo_plugin_active() || ! is_singular( 'page' ) ) {
		return $title;
	}
	$custom = get_post_meta( get_queried_object_id(), 'fgl_seo_title', true );
	return $custom ? $custom : $title;
}
add_filter( 'pre_get_document_title', 'fgl_document_title' );

/**
 * Meta description and social sharing tags.
 */
function fgl_meta_tags() {
	if ( fgl_seo_plugin_active() || ! is_singular( 'page' ) ) {
		return;
	}
	$id    = get_queried_object_id();
	$desc  = get_post_meta( $id, 'fgl_seo_description', true );
	$title = wp_get_document_title();
	if ( $desc ) {
		echo '<meta name="description" content="' . esc_attr( $desc ) . '">' . "\n";
		echo '<meta property="og:description" content="' . esc_attr( $desc ) . '">' . "\n";
	}
	echo '<meta property="og:type" content="website">' . "\n";
	echo '<meta property="og:title" content="' . esc_attr( $title ) . '">' . "\n";
	echo '<meta property="og:url" content="' . esc_url( get_permalink( $id ) ) . '">' . "\n";
	echo '<meta property="og:site_name" content="' . esc_attr( get_bloginfo( 'name' ) ) . '">' . "\n";
	$image = has_post_thumbnail( $id ) ? get_the_post_thumbnail_url( $id, 'large' ) : get_theme_file_uri( 'assets/FTT-logo.jpeg' );
	echo '<meta property="og:image" content="' . esc_url( $image ) . '">' . "\n";
	echo '<meta name="twitter:card" content="summary_large_image">' . "\n";
}
add_action( 'wp_head', 'fgl_meta_tags', 2 );
