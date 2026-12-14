<?php
/**
 * Site setup: creates the Forex Trade Technology pages (the HTML site's own markup, one Element block per HTML element) with their URLs, sets the home page
 * and pretty permalinks. Runs from Appearance > Forex Trade Technology Setup in small batches so it never times out.
 *
 * Safe to run again: pages that already exist at a URL are left alone unless "Replace pages" is ticked, and then
 * only pages this theme created are replaced.
 *
 * @package forex-trade-technology
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const FGL_SETUP_BATCH = 4;

/**
 * Page records from inc/pages.json, parents first.
 */
function fgl_setup_pages() {
	static $pages = null;
	if ( null === $pages ) {
		$file  = FGL_DIR . '/inc/pages.json';
		$pages = file_exists( $file ) ? json_decode( file_get_contents( $file ), true ) : array(); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- local theme file.
		$pages = is_array( $pages ) ? $pages : array();
		usort( $pages, function ( $a, $b ) {
			$da = substr_count( trim( $a['route'], '/' ), '/' ) + ( '/' === $a['route'] ? -1 : 0 );
			$db = substr_count( trim( $b['route'], '/' ), '/' ) + ( '/' === $b['route'] ? -1 : 0 );
			return $da === $db ? $a['order'] - $b['order'] : $da - $db;
		} );
	}
	return $pages;
}

/**
 * Page path WordPress uses for a route ('/' is the page "home").
 */
function fgl_setup_path( $route ) {
	return '/' === $route ? 'home' : trim( $route, '/' );
}

/**
 * Fill the placeholders in stored markup with this site's addresses.
 */
function fgl_setup_content( $content ) {
	return strtr( $content, array(
		'%%HOME%%'  => untrailingslashit( home_url() ),
		'%%THEME%%' => untrailingslashit( get_theme_file_uri() ),
		'%%YEAR%%'  => gmdate( 'Y' ),
	) );
}

/**
 * How many of the theme's pages exist.
 */
function fgl_setup_status() {
	$found = 0;
	foreach ( fgl_setup_pages() as $p ) {
		if ( isset( $p['status'] ) ) {
			continue;
		}
		$page = get_page_by_path( fgl_setup_path( $p['route'] ), OBJECT, 'page' );
		if ( $page && 'trash' !== $page->post_status ) {
			++$found;
		}
	}
	return array( 'found' => $found, 'total' => count( array_filter( fgl_setup_pages(), function ( $p ) {
		return ! isset( $p['status'] );
	} ) ) );
}

/**
 * Admin page.
 */
function fgl_setup_menu() {
	add_theme_page( __( 'Forex Trade Technology Setup', 'forex-trade-technology' ), __( 'Forex Trade Technology Setup', 'forex-trade-technology' ), 'manage_options', 'fgl-setup', 'fgl_setup_screen' );
}
add_action( 'admin_menu', 'fgl_setup_menu' );

/**
 * Send the admin to the setup screen once, right after the theme is activated.
 */
function fgl_setup_after_switch() {
	set_transient( 'fgl_setup_redirect', 1, 60 );
}
add_action( 'after_switch_theme', 'fgl_setup_after_switch' );

function fgl_setup_redirect() {
	if ( ! get_transient( 'fgl_setup_redirect' ) || wp_doing_ajax() || ! current_user_can( 'manage_options' ) ) {
		return;
	}
	delete_transient( 'fgl_setup_redirect' );
	if ( isset( $_GET['activate-multi'] ) || is_network_admin() ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		return;
	}
	wp_safe_redirect( admin_url( 'themes.php?page=fgl-setup' ) );
	exit;
}
add_action( 'admin_init', 'fgl_setup_redirect' );

/**
 * Notice on other admin screens while pages are missing.
 */
function fgl_setup_notice() {
	$screen = get_current_screen();
	if ( ! current_user_can( 'manage_options' ) || ( $screen && 'appearance_page_fgl-setup' === $screen->id ) || get_option( 'fgl_setup_done' ) ) {
		return;
	}
	printf(
		'<div class="notice notice-info"><p>%s <a class="button button-primary" href="%s">%s</a></p></div>',
		esc_html__( 'Forex Trade Technology theme: create the site pages (14 pages, same design as the HTML site) in one click.', 'forex-trade-technology' ),
		esc_url( admin_url( 'themes.php?page=fgl-setup' ) ),
		esc_html__( 'Open setup', 'forex-trade-technology' )
	);
}
add_action( 'admin_notices', 'fgl_setup_notice' );

/**
 * Setup screen.
 */
function fgl_setup_screen() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$status = fgl_setup_status();
	wp_enqueue_script( 'fgl-setup', get_theme_file_uri( 'assets/js/setup.js' ), array(), FGL_VERSION, true );
	wp_localize_script( 'fgl-setup', 'fglSetup', array(
		'ajax'  => admin_url( 'admin-ajax.php' ),
		'nonce' => wp_create_nonce( 'fgl_setup' ),
		'total' => $status['total'],
		'text'  => array(
			'working' => __( 'Creating pages…', 'forex-trade-technology' ),
			'done'    => __( 'Done. Your site is ready.', 'forex-trade-technology' ),
			'error'   => __( 'Something went wrong. Click the button again to continue where it stopped.', 'forex-trade-technology' ),
		),
	) );
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Forex Trade Technology Setup', 'forex-trade-technology' ); ?></h1>
		<p style="max-width:46rem;font-size:14px"><?php esc_html_e( 'This creates every page of the Forex Trade Technology website at the same addresses as the HTML site (for example /solutions/brokerage-setup/), with exactly the same HTML and design. Every heading, paragraph, link, button and image is its own block: click it in the page editor to change its text, or use the sidebar for its link, image, classes and other attributes. The header and footer are edited in Appearance > Editor > Patterns or Template Parts.', 'forex-trade-technology' ); ?></p>
		<p><strong><?php echo esc_html( sprintf( /* translators: 1: pages found, 2: total pages */ __( 'Pages found: %1$d of %2$d', 'forex-trade-technology' ), $status['found'], $status['total'] ) ); ?></strong></p>
		<form id="fgl-setup-form" style="margin-top:1.5rem">
			<p><label><input type="checkbox" name="front" value="1" checked> <?php esc_html_e( 'Use the "Home" page as the front page', 'forex-trade-technology' ); ?></label></p>
			<p><label><input type="checkbox" name="permalinks" value="1" checked> <?php esc_html_e( 'Use pretty page addresses (Settings > Permalinks: Post name)', 'forex-trade-technology' ); ?></label></p>
			<p><label><input type="checkbox" name="replace" value="1"> <?php esc_html_e( 'Replace pages this theme created before with a fresh copy (your edits to them are lost; earlier versions stay in Revisions)', 'forex-trade-technology' ); ?></label></p>
			<p><button type="submit" class="button button-primary button-hero"><?php esc_html_e( 'Create the pages', 'forex-trade-technology' ); ?></button></p>
			<div id="fgl-setup-progress" hidden style="max-width:32rem;margin-top:1rem">
				<div style="height:10px;background:#dcdcde;border-radius:5px;overflow:hidden"><div id="fgl-setup-bar" style="height:100%;width:0;background:#14b87a;transition:width .3s"></div></div>
				<p id="fgl-setup-message" aria-live="polite"></p>
			</div>
		</form>
		<p id="fgl-setup-links" hidden>
			<a class="button" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'View the site', 'forex-trade-technology' ); ?></a>
			<a class="button" href="<?php echo esc_url( admin_url( 'edit.php?post_type=page' ) ); ?>"><?php esc_html_e( 'Edit pages', 'forex-trade-technology' ); ?></a>
			<a class="button" href="<?php echo esc_url( admin_url( 'site-editor.php' ) ); ?>"><?php esc_html_e( 'Open the Site Editor', 'forex-trade-technology' ); ?></a>
		</p>
	</div>
	<?php
}

/**
 * One batch of the import (AJAX).
 */
function fgl_setup_ajax() {
	check_ajax_referer( 'fgl_setup', 'nonce' );
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_send_json_error( array( 'message' => 'forbidden' ), 403 );
	}
	$offset  = isset( $_POST['offset'] ) ? absint( $_POST['offset'] ) : 0;
	$replace = ! empty( $_POST['replace'] );
	$pages   = fgl_setup_pages();
	$total   = count( $pages );
	$created = 0;

	foreach ( array_slice( $pages, $offset, FGL_SETUP_BATCH ) as $p ) {
		$path     = fgl_setup_path( $p['route'] );
		$existing = get_page_by_path( $path, OBJECT, 'page' );
		if ( $existing && 'trash' === $existing->post_status ) {
			$existing = null;
		}
		// WordPress creates a draft "Privacy Policy" page on install: fill it with the site's policy.
		$wp_draft = $existing && 'draft' === $existing->post_status && (int) get_option( 'wp_page_for_privacy_policy' ) === $existing->ID;
		if ( $existing && ! $wp_draft && ! ( $replace && get_post_meta( $existing->ID, '_fgl_route', true ) ) ) {
			continue;
		}
		$parent = 0;
		if ( $p['parent'] ) {
			$parent_page = get_page_by_path( fgl_setup_path( $p['parent'] ), OBJECT, 'page' );
			$parent      = $parent_page ? $parent_page->ID : 0;
		}
		$data = array(
			'post_type'    => 'page',
			'post_status'  => isset( $p['status'] ) ? $p['status'] : 'publish',
			'post_title'   => $p['title'],
			'post_name'    => $p['slug'],
			'post_parent'  => $parent,
			'menu_order'   => (int) $p['order'],
			'post_content' => fgl_setup_content( $p['content'] ),
		);
		if ( ! empty( $p['template'] ) ) {
			$data['page_template'] = $p['template'];
		}
		if ( $existing ) {
			$data['ID'] = $existing->ID;
		}
		// wp_insert_post() expects slashed data; block markup contains backslashes in its JSON.
		$id = wp_insert_post( wp_slash( $data ), true );
		if ( is_wp_error( $id ) ) {
			wp_send_json_error( array( 'message' => $id->get_error_message() ) );
		}
		update_post_meta( $id, '_fgl_route', $p['route'] );
		update_post_meta( $id, 'fgl_seo_title', $p['seo_title'] );
		update_post_meta( $id, 'fgl_seo_description', $p['description'] );
		++$created;
	}

	$next = $offset + FGL_SETUP_BATCH;
	$done = $next >= $total;
	if ( $done ) {
		fgl_setup_finish( ! empty( $_POST['front'] ), ! empty( $_POST['permalinks'] ) );
	}
	wp_send_json_success( array( 'next' => $next, 'total' => $total, 'done' => $done, 'created' => $created ) );
}
add_action( 'wp_ajax_fgl_setup', 'fgl_setup_ajax' );

/**
 * Front page, privacy page and permalinks.
 *
 * @param bool $front      Set the home page as front page.
 * @param bool $permalinks Switch plain permalinks to /%postname%/.
 */
function fgl_setup_finish( $front, $permalinks ) {
	$home = get_page_by_path( 'home', OBJECT, 'page' );
	if ( $front && $home ) {
		update_option( 'show_on_front', 'page' );
		update_option( 'page_on_front', $home->ID );
	}
	$privacy = get_page_by_path( 'privacy-policy', OBJECT, 'page' );
	if ( $privacy && get_post_meta( $privacy->ID, '_fgl_route', true ) ) {
		update_option( 'wp_page_for_privacy_policy', $privacy->ID );
	}
	if ( $permalinks && '' === get_option( 'permalink_structure' ) ) {
		global $wp_rewrite;
		$wp_rewrite->set_permalink_structure( '/%postname%/' );
	}
	flush_rewrite_rules( false );
	update_option( 'fgl_setup_done', 1 );
}
