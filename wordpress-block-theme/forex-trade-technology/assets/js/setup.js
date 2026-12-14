/* Forex Trade Technology Setup screen: creates the pages a few at a time until all are done. */
( function () {
	var form = document.getElementById( 'fgl-setup-form' );
	if ( ! form || ! window.fglSetup ) {
		return;
	}
	var bar = document.getElementById( 'fgl-setup-bar' );
	var msg = document.getElementById( 'fgl-setup-message' );
	var box = document.getElementById( 'fgl-setup-progress' );
	var links = document.getElementById( 'fgl-setup-links' );
	var button = form.querySelector( 'button' );

	function step( offset ) {
		var data = new FormData( form );
		data.append( 'action', 'fgl_setup' );
		data.append( 'nonce', fglSetup.nonce );
		data.append( 'offset', offset );
		return fetch( fglSetup.ajax, { method: 'POST', body: data, credentials: 'same-origin' } )
			.then( function ( r ) { return r.json(); } )
			.then( function ( res ) {
				if ( ! res || ! res.success ) {
					throw new Error( res && res.data && res.data.message ? res.data.message : 'error' );
				}
				var d = res.data;
				bar.style.width = Math.min( 100, Math.round( 100 * Math.min( d.next, d.total ) / d.total ) ) + '%';
				msg.textContent = fglSetup.text.working + ' ' + Math.min( d.next, d.total ) + ' / ' + d.total;
				return d.done ? d : step( d.next );
			} );
	}

	form.addEventListener( 'submit', function ( e ) {
		e.preventDefault();
		button.disabled = true;
		box.hidden = false;
		msg.textContent = fglSetup.text.working;
		step( 0 ).then( function () {
			bar.style.width = '100%';
			msg.textContent = fglSetup.text.done;
			links.hidden = false;
		} ).catch( function ( err ) {
			msg.textContent = fglSetup.text.error + ' (' + err.message + ')';
		} ).finally( function () {
			button.disabled = false;
		} );
	} );
}() );
