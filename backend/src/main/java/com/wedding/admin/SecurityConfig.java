package com.wedding.admin;

import java.time.Clock;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * The shared admin login. Guests and admins both use /graphql, so what needs an admin is marked in
 * AdminDataFetcher rather than here.
 */
@Configuration
@EnableMethodSecurity
public class SecurityConfig {

	private static final int MIN_PASSWORD_LENGTH = 12;

	@Bean
	SecurityFilterChain security(HttpSecurity http,
			@Value("${dgs.graphql.graphiql.enabled:false}") boolean graphiqlEnabled) throws Exception {
		var loginLimit = new LoginLimit(Clock.systemUTC());
		return http
			.addFilterBefore(loginLimit, UsernamePasswordAuthenticationFilter.class)
			// Other sites can't misuse an admin's login, because its cookie is "same-site: strict".
			.csrf(csrf -> csrf.disable())
			.authorizeHttpRequests(requests -> {
				requests.requestMatchers("/graphql", "/actuator/health", "/error").permitAll();
				requests.requestMatchers(HttpMethod.GET, "/", "/index.html", "/admin", "/registry", "/rsvp", "/favicon.svg",
						"/assets/**").permitAll();
				// GraphiQL is only switched on for "./gradlew bootRun" on your own computer.
				if (graphiqlEnabled) {
					requests.requestMatchers("/graphiql", "/graphiql/**").permitAll();
				}
				requests.anyRequest().denyAll();
			})
			.formLogin(login -> login.loginProcessingUrl("/auth/login")
				.successHandler((request, response, user) -> {
					loginLimit.succeeded(request);
					response.setStatus(HttpStatus.NO_CONTENT.value());
				})
				.failureHandler((request, response, problem) -> response.setStatus(HttpStatus.UNAUTHORIZED.value())))
			.logout(logout -> logout.logoutUrl("/auth/logout")
				.logoutSuccessHandler((request, response, user) -> response.setStatus(HttpStatus.NO_CONTENT.value())))
			.exceptionHandling(
					problems -> problems.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
			.build();
	}

	@Bean
	PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	@Bean
	UserDetailsService admins(@Value("${wedding.admin-password:}") String password, PasswordEncoder encoder) {
		if (password.length() < MIN_PASSWORD_LENGTH) {
			throw new IllegalStateException("Set WEDDING_ADMIN_PASSWORD to at least 12 characters.");
		}
		return new InMemoryUserDetailsManager(
				User.withUsername("admin").password(encoder.encode(password)).roles("ADMIN").build());
	}

}
