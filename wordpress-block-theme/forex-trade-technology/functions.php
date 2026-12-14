<?php
/**
 * Forex Trade Technology theme.
 *
 * The site looks exactly like the Forex Trade Technology Next.js site because it uses the same files: the
 * stylesheets Next.js builds for the site (assets/css/), its images and the HTML markup Next.js renders, stored
 * as one Element block per HTML element (inc/element-block.php) so each element can be edited on its own. What
 * React does in the browser is done by assets/js/site.js. The theme adds no CSS of its own, and WordPress's own
 * front-end CSS is switched off so it cannot change the design.
 *
 * @package forex-trade-technology
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'FGL_VERSION', '1.0.0' );
define( 'FGL_DIR', get_template_directory() );

require FGL_DIR . '/inc/no-wp-css.php';
require FGL_DIR . '/inc/structure.php';
require FGL_DIR . '/inc/element-block.php';
require FGL_DIR . '/inc/forms.php';
require FGL_DIR . '/inc/seo.php';
require FGL_DIR . '/inc/setup.php';

add_action( 'after_setup_theme', function () {
	add_theme_support( 'title-tag' );
	add_theme_support( 'responsive-embeds' );
	add_theme_support( 'html5', array( 'search-form', 'gallery', 'caption', 'style', 'script' ) );
	// Block editor only: the site's stylesheets, so Element blocks look like the site in the editor (assets/editor/:
	// copies of assets/css/ outside of CSS layers and with the site's positioning !important, so that the
	// editor's own styles do not win over them). Never loaded on the site.
	add_theme_support( 'editor-styles' );
	add_editor_style( array(
		'assets/editor/056db938cae12143.css',
		'assets/editor/91181ae72daf753a.css',
		'assets/editor/editor.css',
	) );
} );

/** <body> attributes of the HTML site other than classes. */
add_action( 'wp_head', function () {
	ob_start();
}, PHP_INT_MAX );
add_action( 'wp_body_open', function () {
	$html = ob_get_clean();
	echo preg_replace( '/<body\b([^>]*)>/', '<body$1 ' . 'style="--bs-ink:#161816;--bs-dark:#141613;--bs-deep:#101210;--bs-lime:#d8e9a2;--bs-lime-strong:#c3d982;--bs-stone:#f4f5f0;--bs-white:#fff;--bs-muted:#767970;--bs-border:#dedfd8;--bs-radius:22px;--bs-shell:min(1210px, calc(100% - 88px));--bs-inner-header-h:240px;--bs-section-y:clamp(48px, 5.5vw, 72px);--bs-card-gap:16px;--ftt-cta-bg:#e8f1d8;--ftt-cta-ink:#172118;--ftt-cta-muted:#45543f;--ftt-cta-accent:#63842f;--ftt-cta-button:#1b281c;--ftt-footer-bg:#10130f"' . '>', (string) $html, 1 ); // phpcs:ignore WordPress.Security.EscapeOutput
}, -PHP_INT_MAX );

/** Head of the HTML site: theme colour, icons and font preconnects. */
add_action( 'wp_head', function () {
}, 2 );

add_action( 'wp_enqueue_scripts', function () {
	wp_enqueue_style( 'ftt-style-0', get_theme_file_uri( 'assets/css/056db938cae12143.css' ), array(), FGL_VERSION );
	wp_enqueue_style( 'ftt-style-1', get_theme_file_uri( 'assets/css/91181ae72daf753a.css' ), array(), FGL_VERSION );
	wp_enqueue_script( 'ftt-site', get_theme_file_uri( 'assets/js/site.js' ), array( 'fgl-wp' ), FGL_VERSION, array( 'in_footer' => true, 'strategy' => 'defer' ) );
	wp_add_inline_script( 'ftt-site', 'window.FTT_FORM_ENDPOINT = ' . wp_json_encode( rest_url( 'ftt/v1/contact' ) ) . ';', 'before' );
	wp_enqueue_script( 'fgl-wp', get_theme_file_uri( 'assets/js/wp.js' ), array(), FGL_VERSION, array( 'in_footer' => true, 'strategy' => 'defer' ) );
	wp_localize_script( 'fgl-wp', 'fglWp', array(
		'home' => untrailingslashit( wp_make_link_relative( home_url( '/' ) ) ) . '/',
	) );
} );
