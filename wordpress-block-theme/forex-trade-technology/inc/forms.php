<?php
/**
 * Sends the contact form and the "Suggest a change" feedback form by email.
 *
 * On the Next.js site both forms post to /api/contact (app/api/contact/route.ts). On WordPress assets/js/site.js posts
 * them to the REST route below (functions.php gives site.js its address), which checks the same fields and answers in
 * the same way: { ok, message } and the same HTTP status codes. Messages go to the site admin email with wp_mail();
 * change it with the "ftt_form_recipient" filter.
 *
 * @package forex-trade-technology
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'rest_api_init', function () {
	register_rest_route( 'ftt/v1', '/contact', array(
		'methods'             => 'POST',
		'callback'            => 'ftt_send_form',
		'permission_callback' => '__return_true',
	) );
} );

/**
 * A posted field: a string, trimmed and cut to $max characters, as read() in route.ts.
 *
 * @param WP_REST_Request $request Request.
 * @param string          $key     Field.
 * @param int             $max     Length.
 */
function ftt_form_field( $request, $key, $max ) {
	$v = $request->get_param( $key );
	return is_string( $v ) ? mb_substr( trim( wp_unslash( $v ) ), 0, $max ) : '';
}

/**
 * Check and send a form.
 *
 * @param WP_REST_Request $request Request.
 */
function ftt_send_form( $request ) {
	$json   = function ( $payload, $status = 200 ) {
		return new WP_REST_Response( $payload, $status );
	};
	$origin = $request->get_header( 'origin' );
	$home   = wp_parse_url( home_url() );
	$own    = $home['scheme'] . '://' . $home['host'] . ( isset( $home['port'] ) ? ':' . $home['port'] : '' );
	if ( $origin && $origin !== $own ) {
		return $json( array( 'message' => 'Invalid form origin.' ), 403 );
	}
	if ( false === strpos( (string) $request->get_header( 'content_type' ), 'multipart/form-data' ) ) {
		return $json( array( 'message' => 'Invalid form encoding.' ), 415 );
	}
	// Honeypot: answer as if it was sent.
	if ( '' !== ftt_form_field( $request, 'website', 100 ) ) {
		return $json( array( 'ok' => true, 'message' => 'Thank you.' ) );
	}
	$feedback = 'website-feedback' === ftt_form_field( $request, 'kind', 40 );
	$name     = ftt_form_field( $request, 'name', 100 );
	$email    = ftt_form_field( $request, 'email', 150 );
	$message  = ftt_form_field( $request, 'message', 4000 );
	if ( mb_strlen( $name ) < 2 || ! preg_match( '/^[^\s@]+@[^\s@]+\.[^\s@]+$/', $email ) || mb_strlen( $message ) < 10 ) {
		return $json( array( 'message' => 'Enter your name, a valid email and a project description of at least 10 characters.' ), 400 );
	}
	$other = array();
	$keys  = $feedback ? array( 'pageUrl', 'section', 'category' ) : array( 'company', 'country', 'contact', 'interest', 'stage' );
	foreach ( $keys as $k ) {
		$other[] = $k . ': ' . ftt_form_field( $request, $k, 'pageUrl' === $k ? 500 : 150 );
	}
	$to      = apply_filters( 'ftt_form_recipient', get_option( 'admin_email' ) );
	$subject = $feedback ? 'Website change request — Forex Trade Technology' : 'New Forex Trade Technology enquiry';
	$text    = implode( "\n", array_merge(
		array( $feedback ? 'New website change request' : 'New enquiry', 'Name: ' . $name, 'Email: ' . $email ),
		$other,
		array( '', $message )
	) );
	$headers = array( 'Reply-To: ' . str_replace( array( "\r", "\n" ), '', $name ) . ' <' . sanitize_email( $email ) . '>' );
	if ( ! $to || ! wp_mail( $to, $subject, $text, $headers ) ) {
		return $json( array( 'message' => 'Email delivery failed. Please try again later.' ), 502 );
	}
	return $json( array(
		'ok'      => true,
		'message' => $feedback ? 'Your website feedback was accepted by the email provider.' : 'Your enquiry was accepted by the email provider.',
	) );
}
