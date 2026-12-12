/*!
 * contact-form.js — contact form without WordPress.
 *
 * Divi's own validation, error messages and redirect are kept untouched; only the final
 * POST to WordPress is replaced. After a valid submission the visitor is redirected to
 * the thank-you page (grazie-di-avermi-contattato/), exactly like on the WordPress site.
 *
 * A static site cannot send e-mail by itself. To receive the messages, set `endpoint`
 * below to a form service URL (Formspree, FormSubmit, Getform, Basin, your own API...):
 * the fields are POSTed there before redirecting. Empty = no message is delivered.
 */
(function ($) {
	'use strict';

	var CONFIG = {
		endpoint: '',  // e.g. 'https://formspree.io/f/xxxxxxx'
		successMessage: 'Grazie per averci contattato',  // Divi's default (it_IT)
		errorMessage: 'Si è verificato un errore durante l\'invio del messaggio. Riprova più tardi.'
	};

	function send(params) {
		if (!CONFIG.endpoint) {
			return $.Deferred().resolve().promise();
		}
		// Divi posts the field labels as JSON in et_pb_contact_email_fields_<n>
		var values = {}, data = {};
		$.each(params, function (i, p) { values[p.name] = p.value; });
		$.each(params, function (i, p) {
			if (/^et_pb_contact_email_fields_/.test(p.name)) {
				$.each(JSON.parse(p.value || '[]'), function (j, f) {
					data[f.field_label || f.original_id] = values[f.field_id] || '';
					if (f.field_type === 'email') { data._replyto = values[f.field_id] || ''; }
				});
			}
		});
		return $.ajax({ url: CONFIG.endpoint, type: 'POST', data: data, dataType: 'text',
			headers: { Accept: 'application/json' } });
	}

	// Divi asks its reCAPTCHA helper for a token before submitting. reCAPTCHA is not
	// configured on this site (no site key), so the helper always answers "disabled".
	window.etCore = { api: { spam: { recaptcha: {
		isEnabled: function () { return false; },
		interaction: function () { return Promise.resolve(''); }
	} } } };

	// Divi submits with $container.load(formAction + ' #id > *', fields, callback) and,
	// when the response has no error, redirects to the form's data-redirect_url.
	var originalLoad = $.fn.load;
	$.fn.load = function (url, params, callback) {
		var $container = this;
		if (typeof url !== 'string' || !$.isArray(params) || !$container.hasClass('et_pb_contact_form_container')) {
			return originalLoad.apply(this, arguments);
		}
		send(params).then(function () {
			// What WordPress answered after a successful submission: only the message.
			var html = '<div class="et-pb-contact-message"><p>' + CONFIG.successMessage + '</p></div>';
			$container.html(html);
			callback.call($container[0], html, 'success');
		}, function () {
			var html = '<p class="et_pb_contact_error_text">' + CONFIG.errorMessage + '</p>';
			$container.find('.et-pb-contact-message').html(html);
			callback.call($container[0], '<div>' + html + '</div>', 'success');  // no redirect
		});
		return $container;
	};
})(jQuery);
