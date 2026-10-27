import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axiosInstance";
import "../css/login.css";

const CONTACT_PHONE = "9916300450";
const WHATSAPP_NUMBER = "919916300450";
const PUBLIC_EMAIL = "info@conquesttechnosolutions.com";
const WEBSITE_URL = "https://conquesttechnosolutions.com";

const Login = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    phone: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const login = async (e) => {
    e.preventDefault();

    setMessage("");
    setIsLoggingIn(true);

    try {
      const res = await api.post(
        "/auth/login",
        form
      );

      localStorage.setItem(
        "token",
        res.data.token
      );

      localStorage.setItem(
        "user",
        JSON.stringify(
          res.data.user
        )
      );

      if (
        res.data.user.role ===
        "admin"
      ) {
        navigate(
          "/admin/clients"
        );
      } else {
        navigate(
          "/client/dashboard"
        );
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Login failed"
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="public-login-page">

      {/* =====================================================
          VIDEO BACKGROUND
      ====================================================== */}

      <div
        className="video-wallpaper"
        aria-hidden="true"
      >
        <video
          className="video-wallpaper-media"
          autoPlay
          muted
          loop
          playsInline
        >
          <source
            src="/videos/login-wallpaper.mp4"
            type="video/mp4"
          />
        </video>

        <div className="video-wallpaper-overlay" />
      </div>


      {/* =====================================================
          HEADER
      ====================================================== */}

      <header className="public-header">

        {/* LOCEXA PORTAL BRAND */}

        <div className="public-brand">
          <img
            className="public-logo"
            src="/images/locexa-logo.png"
            alt="Locexa Business Growth Intelligence"
          />

          <span className="brand-powered-by">
            A Product by Conquest Techno Solutions
          </span>
        </div>


        {/* NAVIGATION */}

        <nav className="public-nav">

          <a href="#services">
            Services
          </a>

          <a href="#benefits">
            Benefits
          </a>

          <a href="#contact">
            Contact
          </a>

          <a
            href="#login"
            className="nav-login-btn"
          >
            Client Login
          </a>

        </nav>
      </header>


      <main>

        {/* =====================================================
            HERO
        ====================================================== */}

        <section className="public-hero">

          <div className="hero-content">

            <span className="hero-badge">
              Google Business Performance Portal
            </span>

            <h2>
              Make your business more visible on Google Search and Google Maps.
            </h2>

            <p>
              CTS helps local businesses improve their online presence through
              Google Business Profile optimization, local SEO content,
              AI-powered weekly posts, review response support, and performance
              reporting.
            </p>


            {/* HERO ACTIONS */}

            <div className="hero-actions">

              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer"
                className="primary-action"
              >
                WhatsApp CTS
              </a>

              <a
                href={`tel:${CONTACT_PHONE}`}
                className="secondary-action"
              >
                Call Now
              </a>

            </div>


            {/* HERO STATS */}

            <div className="hero-stats">

              <div>
                <h3>GBP</h3>
                <p>
                  Optimization
                </p>
              </div>

              <div>
                <h3>SEO</h3>
                <p>
                  Local Growth
                </p>
              </div>

              <div>
                <h3>AI</h3>
                <p>
                  Creative Posts
                </p>
              </div>

            </div>

          </div>


          {/* ===================================================
              CLIENT LOGIN
          ==================================================== */}

          <div
            className="hero-login-card"
            id="login"
          >

            <div className="login-card-header">

              <span>
                Existing CTS Client
              </span>

              <h2>
                Client Login
              </h2>

              <p>
                Login to access your business performance dashboard,
                reports, insights, and services.
              </p>

            </div>


            {message && (
              <div className="login-error">
                {message}
              </div>
            )}


            <form onSubmit={login}>

              <div className="login-field">

                <label>
                  Phone Number
                </label>

                <input
                  name="phone"
                  placeholder="Enter your registered phone number"
                  value={form.phone}
                  onChange={handleChange}
                  required
                />

              </div>


              <div className="login-field">

                <label>
                  Password
                </label>

                <input
                  name="password"
                  type="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  required
                />

              </div>


              <button
                type="submit"
                disabled={isLoggingIn}
              >
                {isLoggingIn
                  ? "Logging in..."
                  : "Login"}
              </button>

            </form>


            <div className="login-note">

              <p>
                New to CTS? Contact us to start your Google Business Profile
                growth service and access your Locexa performance portal.
              </p>

            </div>

          </div>

        </section>


        {/* =====================================================
            SERVICES
        ====================================================== */}

        <section
          className="public-section"
          id="services"
        >

          <div className="section-title">

            <span>
              Our Services
            </span>

            <h2>
              Digital growth services for local businesses
            </h2>

            <p>
              We help businesses get discovered by nearby customers and build a
              stronger digital presence.
            </p>

          </div>


          <div className="services-grid">

            <div className="service-card">

              <div className="service-icon">
                📍
              </div>

              <h3>
                Google Business Profile Optimization
              </h3>

              <p>
                Improve your business profile with better information,
                service details, categories, keywords, and regular activity.
              </p>

            </div>


            <div className="service-card">

              <div className="service-icon">
                🔎
              </div>

              <h3>
                Local SEO Content
              </h3>

              <p>
                Create location-focused content that helps your business
                connect with customers searching nearby.
              </p>

            </div>


            <div className="service-card">

              <div className="service-icon">
                🎨
              </div>

              <h3>
                Weekly Creative Posts
              </h3>

              <p>
                Get fresh weekly promotional content and creative posts
                based on your business category and local audience.
              </p>

            </div>


            <div className="service-card">

              <div className="service-icon">
                ⭐
              </div>

              <h3>
                Review Response Support
              </h3>

              <p>
                Build trust with customers through professional and timely
                review response support.
              </p>

            </div>


            <div className="service-card">

              <div className="service-icon">
                📊
              </div>

              <h3>
                Performance Reports
              </h3>

              <p>
                Understand how customers find your business through profile
                views, search views, calls, website clicks, and directions.
              </p>

            </div>


            <div className="service-card">

              <div className="service-icon">
                🌐
              </div>

              <h3>
                Website & Digital Branding
              </h3>

              <p>
                Get website, branding, posters, and digital marketing support
                to strengthen your business identity.
              </p>

            </div>

          </div>

        </section>


        {/* =====================================================
            BENEFITS
        ====================================================== */}

        <section
          className="public-section feature-section"
          id="benefits"
        >

          <div className="section-title">

            <span>
              Why Choose CTS
            </span>

            <h2>
              Simple, local, and growth-focused
            </h2>

          </div>


          <div className="features-row">

            <div>

              <h3>
                Better local visibility
              </h3>

              <p>
                We focus on helping your business appear stronger when
                customers search for services in your area.
              </p>

            </div>


            <div>

              <h3>
                Consistent online activity
              </h3>

              <p>
                Regular updates, creative posts, and optimized content help
                your business profile stay fresh and active.
              </p>

            </div>


            <div>

              <h3>
                Professional digital presence
              </h3>

              <p>
                From profile content to AI-powered posts and digital
                branding, CTS helps your business maintain a professional
                and trustworthy presence online.
              </p>

            </div>


            <div>

              <h3>
                Easy performance tracking
              </h3>

              <p>
                Existing CTS clients can access Locexa to view their Google
                Business performance reports and insights in one place.
              </p>

            </div>

          </div>

        </section>


        {/* =====================================================
            CONTACT
        ====================================================== */}

        <section
          className="contact-section"
          id="contact"
        >

          <div>

            <span>
              Contact CTS
            </span>

            <h2>
              Ready to grow your local business online?
            </h2>

            <p>
              Talk to Conquest Techno Solutions and choose the right digital
              growth service for your business.
            </p>

          </div>


          <div className="contact-actions">

            <a
              href={`tel:${CONTACT_PHONE}`}
            >
              Call: {CONTACT_PHONE}
            </a>


            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp CTS
            </a>


            <a
              href={`mailto:${PUBLIC_EMAIL}`}
            >
              {PUBLIC_EMAIL}
            </a>


            <a
              href={WEBSITE_URL}
              target="_blank"
              rel="noreferrer"
            >
              Visit Website
            </a>

          </div>


          <p className="contact-location">
            Mahadevapura, Bengaluru
          </p>

        </section>

      </main>

    </div>
  );
};

export default Login;