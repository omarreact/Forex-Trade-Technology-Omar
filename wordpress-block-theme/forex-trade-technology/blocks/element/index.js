/**
 * Editor side of the "Element" block (see inc/element-block.php). No build step: plain script on the wp.* globals.
 *
 * Each block draws its own HTML element with the site's Tailwind classes, so the editor shows the page as the site
 * does, and every element can be clicked, selected and edited: text in place, classes and attributes in the
 * sidebar, images with the media library.
 */
( function ( wp ) {
	const el = wp.element.createElement;
	const { Fragment, useState } = wp.element;
	const { registerBlockType } = wp.blocks;
	const { useSelect } = wp.data;
	const { __ } = wp.i18n;
	const {
		useBlockProps, useInnerBlocksProps, InnerBlocks, RichText, InspectorControls, BlockControls,
		MediaUpload, MediaUploadCheck,
	} = wp.blockEditor;
	const {
		PanelBody, TextControl, TextareaControl, SelectControl, Button, ToolbarGroup, ToolbarButton, Flex, FlexBlock, FlexItem,
	} = wp.components;

	const VOID = new Set( [ 'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr' ] );

	// HTML attribute names that React spells differently.
	const RENAME = {
		class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength',
		minlength: 'minLength', colspan: 'colSpan', rowspan: 'rowSpan', srcset: 'srcSet', crossorigin: 'crossOrigin',
		autocomplete: 'autoComplete', autofocus: 'autoFocus', novalidate: 'noValidate', enterkeyhint: 'enterKeyHint',
		inputmode: 'inputMode', 'accept-charset': 'acceptCharset', 'http-equiv': 'httpEquiv', datetime: 'dateTime',
		contenteditable: 'contentEditable', spellcheck: 'spellCheck', usemap: 'useMap', allowfullscreen: 'allowFullScreen',
		playsinline: 'playsInline', referrerpolicy: 'referrerPolicy', autoplay: 'autoPlay', viewbox: 'viewBox',
		preserveaspectratio: 'preserveAspectRatio', 'xlink:href': 'xlinkHref', 'xml:space': 'xmlSpace',
		'xmlns:xlink': 'xmlnsXlink', formaction: 'formAction', formnovalidate: 'formNoValidate',
	};
	const BOOL = new Set( [ 'required', 'disabled', 'readOnly', 'hidden', 'multiple', 'autoFocus', 'noValidate', 'open',
		'allowFullScreen', 'playsInline', 'muted', 'loop', 'autoPlay', 'controls', 'formNoValidate', 'async', 'defer' ] );

	const camel = ( s ) => s.replace( /[-:]([a-z])/g, ( m, c ) => c.toUpperCase() );

	function styleObject( text ) {
		const out = {};
		String( text || '' ).split( ';' ).forEach( ( rule ) => {
			const i = rule.indexOf( ':' );
			if ( i < 1 ) {
				return;
			}
			const name = rule.slice( 0, i ).trim();
			out[ name.startsWith( '--' ) ? name : camel( name.toLowerCase() ) ] = rule.slice( i + 1 ).trim();
		} );
		return out;
	}

	/** The element's HTML attributes as React props (the editor keeps its own id on the block). */
	function reactProps( tag, attrs ) {
		const props = {};
		Object.keys( attrs || {} ).forEach( ( name ) => {
			const value = attrs[ name ];
			const lower = name.toLowerCase();
			if ( ( lower.startsWith( 'on' ) && lower !== 'open' ) || lower === 'id' || lower === 'selected' ) {
				return;
			}
			if ( lower === 'style' ) {
				props.style = styleObject( value );
			} else if ( lower === 'value' && ( tag === 'input' || tag === 'textarea' || tag === 'select' ) ) {
				props.defaultValue = value;
			} else if ( lower === 'checked' ) {
				props.defaultChecked = true;
			} else if ( /^(aria|data)-/.test( lower ) ) {
				props[ lower ] = value;
			} else {
				const key = RENAME[ lower ] || ( /[-:]/.test( lower ) ? camel( lower ) : name );
				props[ key ] = BOOL.has( key ) ? true : value;
			}
		} );
		return props;
	}

	// Links, buttons and forms do nothing when clicked in the editor.
	function inert( tag ) {
		const stop = ( event ) => event.preventDefault();
		if ( tag === 'a' || tag === 'button' || tag === 'label' || tag === 'summary' ) {
			return { onClick: stop };
		}
		return tag === 'form' ? { onSubmit: stop } : {};
	}

	function useElementProps( attributes ) {
		const tag = attributes.tag || 'span';
		return Object.assign( useBlockProps( reactProps( tag, attributes.attrs ) ), inert( tag ) );
	}

	function BoxEdit( { attributes, clientId } ) {
		const count = useSelect( ( select ) => select( 'core/block-editor' ).getBlockCount( clientId ), [ clientId ] );
		const props = useInnerBlocksProps( useElementProps( attributes ), {
			renderAppender: count ? false : InnerBlocks.ButtonBlockAppender,
		} );
		return el( attributes.tag || 'div', props );
	}

	function TextEdit( { attributes, setAttributes } ) {
		const tag = attributes.tag || 'span';
		return el( RichText, Object.assign( useElementProps( attributes ), {
			tagName: tag,
			identifier: 'html',
			value: attributes.html,
			onChange: ( html ) => setAttributes( { html } ),
			placeholder: __( 'Type text…', 'forex-trade-technology' ),
			withoutInteractiveFormatting: tag === 'a' || tag === 'button',
		} ) );
	}

	function RawEdit( { attributes } ) {
		const tag = attributes.tag || 'div';
		const props = useElementProps( attributes );
		if ( tag === 'textarea' ) {
			const area = document.createElement( 'textarea' );
			area.innerHTML = attributes.html || '';
			return el( 'textarea', Object.assign( props, { defaultValue: area.value, readOnly: true } ) );
		}
		return el( tag, Object.assign( props, { dangerouslySetInnerHTML: { __html: attributes.html || '' } } ) );
	}

	function VoidEdit( { attributes } ) {
		const tag = attributes.tag || 'img';
		const props = useElementProps( attributes );
		if ( tag === 'input' ) {
			props.readOnly = true;
		}
		return el( tag, props );
	}

	function ImageButton( { attributes, setAttributes, render } ) {
		return el( MediaUploadCheck, null, el( MediaUpload, {
			allowedTypes: [ 'image' ],
			onSelect: ( media ) => {
				const attrs = Object.assign( {}, attributes.attrs, { src: media.url, alt: media.alt || '' } );
				delete attrs.srcset;
				delete attrs.sizes;
				if ( media.width && 'width' in attrs ) {
					attrs.width = String( media.width );
					attrs.height = String( media.height );
				}
				setAttributes( { attrs } );
			},
			render,
		} ) );
	}

	function Sidebar( { attributes, setAttributes } ) {
		const [ newName, setNewName ] = useState( '' );
		const attrs = attributes.attrs || {};
		const isText = attributes.tag === '';
		const setAttr = ( name, value ) => {
			const next = Object.assign( {}, attrs );
			if ( value === undefined ) {
				delete next[ name ];
			} else {
				next[ name ] = value;
			}
			setAttributes( { attrs: next } );
		};
		const names = Object.keys( attrs ).filter( ( name ) => name !== 'class' );
		const field = { __nextHasNoMarginBottom: true, __next40pxDefaultSize: true };

		return el( InspectorControls, null,
			el( PanelBody, { title: __( 'Element', 'forex-trade-technology' ) },
				! isText && el( TextControl, Object.assign( {}, field, {
					label: __( 'HTML tag', 'forex-trade-technology' ),
					value: attributes.tag,
					onChange: ( tag ) => setAttributes( { tag: tag.toLowerCase().replace( /[^a-z0-9-]/g, '' ) } ),
				} ) ),
				! isText && ! VOID.has( attributes.tag ) && el( SelectControl, Object.assign( {}, field, {
					label: __( 'Content', 'forex-trade-technology' ),
					value: attributes.kind,
					options: [
						{ label: __( 'Text', 'forex-trade-technology' ), value: 'text' },
						{ label: __( 'Other elements (child blocks)', 'forex-trade-technology' ), value: 'box' },
						{ label: __( 'HTML code', 'forex-trade-technology' ), value: 'raw' },
						{ label: __( 'Nothing', 'forex-trade-technology' ), value: 'void' },
					],
					onChange: ( kind ) => setAttributes( { kind } ),
				} ) ),
				! isText && el( TextareaControl, Object.assign( {}, field, {
					label: __( 'Classes', 'forex-trade-technology' ),
					value: attrs.class || '',
					onChange: ( value ) => setAttr( 'class', value === '' ? undefined : value ),
				} ) ),
				( attributes.kind === 'raw' || isText ) && el( TextareaControl, Object.assign( {}, field, {
					label: isText ? __( 'Text (HTML)', 'forex-trade-technology' ) : __( 'Inner HTML', 'forex-trade-technology' ),
					value: attributes.html,
					rows: 6,
					onChange: ( html ) => setAttributes( { html } ),
				} ) ),
				attributes.tag === 'img' && el( ImageButton, {
					attributes, setAttributes,
					render: ( { open } ) => el( Button, { variant: 'secondary', onClick: open }, __( 'Replace image', 'forex-trade-technology' ) ),
				} )
			),
			! isText && el( PanelBody, { title: __( 'Attributes', 'forex-trade-technology' ), initialOpen: names.length < 8 },
				names.map( ( name ) => el( Flex, { key: name, align: 'flex-end', style: { marginBottom: 8 } },
					el( FlexBlock, null, el( TextControl, Object.assign( {}, field, {
						label: name,
						value: attrs[ name ],
						onChange: ( value ) => setAttr( name, value ),
					} ) ) ),
					el( FlexItem, null, el( Button, {
						icon: 'no-alt', size: 'compact', label: __( 'Remove', 'forex-trade-technology' ) + ' ' + name,
						onClick: () => setAttr( name, undefined ),
					} ) )
				) ),
				el( Flex, { align: 'flex-end' },
					el( FlexBlock, null, el( TextControl, Object.assign( {}, field, {
						label: __( 'New attribute', 'forex-trade-technology' ),
						value: newName,
						onChange: setNewName,
					} ) ) ),
					el( FlexItem, null, el( Button, {
						variant: 'secondary',
						disabled: ! /^[a-zA-Z_:][-a-zA-Z0-9_:.]*$/.test( newName ) || newName in attrs,
						onClick: () => {
							setAttr( newName, '' );
							setNewName( '' );
						},
					}, __( 'Add', 'forex-trade-technology' ) ) )
				)
			)
		);
	}

	const KINDS = { text: TextEdit, box: BoxEdit, raw: RawEdit, void: VoidEdit };

	function Edit( props ) {
		const { attributes } = props;
		const kind = VOID.has( attributes.tag ) ? 'void' : attributes.tag === '' ? 'text' : attributes.kind;
		return el( Fragment, null,
			el( KINDS[ kind ] || TextEdit, props ),
			attributes.tag === 'img' && el( BlockControls, { group: 'other' }, el( ToolbarGroup, null, el( ImageButton, {
				attributes: props.attributes, setAttributes: props.setAttributes,
				render: ( { open } ) => el( ToolbarButton, { onClick: open }, __( 'Replace', 'forex-trade-technology' ) ),
			} ) ) ),
			el( Sidebar, props )
		);
	}

	const NAMES = {
		h1: 'Heading 1', h2: 'Heading 2', h3: 'Heading 3', h4: 'Heading 4', h5: 'Heading 5', h6: 'Heading 6',
		p: 'Paragraph', a: 'Link', img: 'Image', ul: 'List', ol: 'List', li: 'List item', button: 'Button',
		section: 'Section', div: 'Box', span: 'Span', svg: 'Icon', form: 'Form', input: 'Field', label: 'Label',
		select: 'Choice field', textarea: 'Text field', nav: 'Navigation', header: 'Header', footer: 'Footer',
		table: 'Table', tr: 'Table row', td: 'Table cell', th: 'Table heading', article: 'Article', aside: 'Aside',
		figure: 'Figure', figcaption: 'Caption', blockquote: 'Quote', strong: 'Bold', em: 'Italic', dl: 'List',
	};

	registerBlockType( 'forex-trade-technology/element', {
		__experimentalLabel( attributes ) {
			const name = attributes.tag === '' ? 'Text' : NAMES[ attributes.tag ] || '<' + attributes.tag + '>';
			if ( ( attributes.kind === 'text' || attributes.tag === '' ) && attributes.html ) {
				const text = attributes.html.replace( /<[^>]*>/g, ' ' ).replace( /&nbsp;/g, ' ' ).replace( /&amp;/g, '&' )
					.replace( /\s+/g, ' ' ).trim();
				if ( text ) {
					return name + ': ' + ( text.length > 40 ? text.slice( 0, 40 ) + '…' : text );
				}
			}
			return name;
		},
		edit: Edit,
		save: ( { attributes } ) => ( attributes.kind === 'box' && ! VOID.has( attributes.tag ) && attributes.tag !== ''
			? el( InnerBlocks.Content ) : null ),
	} );
}( window.wp ) );
