package com.wedding;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/** Serve the React entry point without changing the URL or the invitation fragment. */
@Controller
class SiteController {

	@GetMapping({"/", "/admin", "/registry", "/rsvp"})
	String site() {
		return "forward:/index.html";
	}

}
