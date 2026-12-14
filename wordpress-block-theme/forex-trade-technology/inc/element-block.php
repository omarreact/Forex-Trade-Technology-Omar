<?php
/**
 * The "Element" block (blocks/element): one HTML element of the site, such as a heading, paragraph, link, image or
 * box. Each one can be selected and edited on its own in the block editor, and the site prints it exactly as the
 * HTML site writes it: the same tag, Tailwind classes and attributes, with no wrapper and no WordPress classes.
 *
 * Attributes:
 *   tag   HTML tag; "" for a run of text between elements.
 *   kind  text (inner HTML edited as rich text), box (child blocks), raw (inner HTML kept as it is, e.g. icons),
 *         void (no content, e.g. <img>).
 *   attrs HTML attributes, name => value.
 *   html  Inner HTML for text and raw.
 *   ws    Whitespace printed before the element, as in the HTML site (it matters between inline elements).
 *   end   Whitespace printed before the closing tag of a box.
 *
 * @package forex-trade-technology
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'init', function () {
	register_block_type( FGL_DIR . '/blocks/element', array( 'render_callback' => 'fgl_element_render' ) );
} );

/**
 * The editor saves line breaks between child blocks; the site's spacing comes from "ws" instead, so those line
 * breaks are removed before the blocks are drawn. Runs once for each top-level block, for its whole tree.
 */
add_filter( 'render_block_data', function ( $parsed_block, $source_block = null, $parent_block = null ) {
	return null === $parent_block ? fgl_element_tidy( $parsed_block ) : $parsed_block;
}, 10, 3 );

/**
 * Empty the text between the child blocks of every Element block in a parsed block tree.
 *
 * @param array $block Parsed block.
 * @return array
 */
function fgl_element_tidy( $block ) {
	if ( empty( $block['innerBlocks'] ) ) {
		return $block;
	}
	if ( 'forex-trade-technology/element' === ( $block['blockName'] ?? '' ) ) {
		foreach ( $block['innerContent'] as $i => $chunk ) {
			if ( is_string( $chunk ) ) {
				$block['innerContent'][ $i ] = '';
			}
		}
		$block['innerHTML'] = '';
	}
	foreach ( $block['innerBlocks'] as $i => $inner ) {
		$block['innerBlocks'][ $i ] = fgl_element_tidy( $inner );
	}
	return $block;
}

/**
 * Whitespace only, or "".
 *
 * @param mixed $text Text.
 * @return string
 */
function fgl_element_space( $text ) {
	return is_string( $text ) && preg_match( '/\A[ \t\n\r\f]*\z/', $text ) ? $text : '';
}

/**
 * HTML attributes. An empty value is printed as a bare name (required, hidden…). Event handlers are left out, and
 * links cannot use javascript: or other script URLs.
 *
 * @param array $attrs Name => value.
 * @return string
 */
function fgl_element_attributes( $attrs ) {
	$out = '';
	foreach ( (array) $attrs as $name => $value ) {
		$name = (string) $name;
		if ( ! preg_match( '/\A[a-zA-Z_:][-a-zA-Z0-9_:.]*\z/', $name ) ) {
			continue;
		}
		$lower = strtolower( $name );
		if ( 0 === strpos( $lower, 'on' ) && 'open' !== $lower ) {
			continue;
		}
		if ( is_array( $value ) || is_object( $value ) || false === $value || null === $value ) {
			continue;
		}
		$value = true === $value ? '' : (string) $value;
		if ( in_array( $lower, array( 'href', 'src', 'action', 'formaction', 'poster', 'xlink:href' ), true )
			&& preg_match( '/\A[\s\x00-\x1f]*(?:javascript|vbscript|data(?![\s\x00-\x1f]*:[\s\x00-\x1f]*image\/))[\s\x00-\x1f]*:/i', $value ) ) {
			continue;
		}
		$out .= '' === $value ? ' ' . $name : ' ' . $name . '="' . esc_attr( $value ) . '"';
	}
	return $out;
}

/**
 * Print an Element block.
 *
 * @param array    $attributes Block attributes.
 * @param string   $content    Child blocks, already drawn.
 * @return string
 */
function fgl_element_render( $attributes, $content ) {
	$ws   = fgl_element_space( $attributes['ws'] ?? '' );
	$tag  = strtolower( (string) ( $attributes['tag'] ?? '' ) );
	$kind = (string) ( $attributes['kind'] ?? 'text' );
	$html = (string) ( $attributes['html'] ?? '' );

	if ( '' === $tag ) {
		return $ws . $html;
	}
	if ( ! preg_match( '/\A[a-z][a-z0-9-]*\z/', $tag ) ) {
		return '';
	}
	$open = '<' . $tag . fgl_element_attributes( $attributes['attrs'] ?? array() ) . '>';
	$void = array( 'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr' );
	if ( in_array( $tag, $void, true ) ) {
		return $ws . $open;
	}
	if ( 'box' === $kind ) {
		$html = $content . fgl_element_space( $attributes['end'] ?? '' );
	} elseif ( 'void' === $kind ) {
		$html = '';
	}
	return $ws . $open . $html . '</' . $tag . '>';
}
