(function () {
  "use strict";

  var API = "https://hmerologiosillogou.vercel.app/api/site-content";

  function cleanText(value) {
    return typeof value === "string" ? value : "";
  }

  function getNode(root, item) {
    if (!root || !item || !item.selector) return null;
    var nodes = root.querySelectorAll(item.selector);
    return nodes[Math.max(0, Number(item.index) || 0)] || null;
  }

  function setLeadingText(node, value) {
    if (!node) return;
    var textNode = null;
    for (var i = 0; i < node.childNodes.length; i += 1) {
      if (node.childNodes[i].nodeType === 3 && String(node.childNodes[i].nodeValue || "").trim()) {
        textNode = node.childNodes[i];
        break;
      }
    }
    if (textNode) {
      textNode.nodeValue = value + " ";
    } else {
      node.insertBefore(document.createTextNode(value + " "), node.firstChild || null);
    }
  }

  function setMultiline(node, value) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
    String(value || "").split(/\r?\n/).forEach(function (line, index) {
      if (index) node.appendChild(document.createElement("br"));
      node.appendChild(document.createTextNode(line));
    });
  }

  function normalizePhone(value) {
    var digits = String(value || "").replace(/\D+/g, "");
    if (digits.indexOf("30") === 0) return "+" + digits;
    return digits ? "+30" + digits : "";
  }

  function transformed(value, transform) {
    if (transform === "mailto") return value ? "mailto:" + value : "";
    if (transform === "tel") return value ? "tel:" + normalizePhone(value) : "";
    if (transform === "formsubmit") return value ? "https://formsubmit.co/" + value : "";
    return value;
  }

  function applyMapping(root, fields, item) {
    if (!Object.prototype.hasOwnProperty.call(fields, item.key)) return;
    var node = getNode(root, item);
    if (!node) return;
    var value = cleanText(fields[item.key]);

    if (item.attr) {
      node.setAttribute(item.attr, transformed(value, item.transform));
      return;
    }

    if (item.mode === "leading") {
      setLeadingText(node, value);
      return;
    }

    if (item.mode === "multiline") {
      setMultiline(node, value);
      return;
    }

    node.textContent = value;
  }

  function applyGeneral(root, general, mappings) {
    (mappings || []).forEach(function (item) {
      if (!Object.prototype.hasOwnProperty.call(general, item.key)) return;

      var node = getNode(root, item);
      if (!node) return;

      var value = cleanText(general[item.key]);

      if (item.attr) {
        node.setAttribute(item.attr, transformed(value, item.transform));
      } else if (item.mode === "leading") {
        setLeadingText(node, value);
      } else if (item.mode === "multiline") {
        setMultiline(node, value);
      } else {
        node.textContent = value;
      }
    });
  }

  function applyStyleVars(root, fields) {
    Object.keys(fields || {}).forEach(function (key) {
      if (key.indexOf("style_") !== 0) return;

      var cssName = "--cms-" + key.slice(6).replace(/_/g, "-");
      root.style.setProperty(cssName, fields[key]);
    });
  }

  // Restore scroll bridge from working commit 7584858.
  // When "Δες περισσότερα" opens an event inside the iframe,
  // the iframe asks the Carrd parent page to scroll to its top.
  function installCarrdScrollBridge() {
    if (window.__SEPSYG_CARRD_SCROLL_BRIDGE_V75__) return;

    window.__SEPSYG_CARRD_SCROLL_BRIDGE_V75__ = true;

    window.addEventListener("message", function (event) {
      var data = event && event.data;

      if (!data || data.type !== "SEPSYG_SCROLL_TO_EMBED_TOP") return;

      var frames = document.querySelectorAll("iframe");
      var sourceFrame = null;

      for (var i = 0; i < frames.length; i += 1) {
        if (frames[i].contentWindow === event.source) {
          sourceFrame = frames[i];
          break;
        }
      }

      if (!sourceFrame) return;

      var menu = document.querySelector("#sepsyg-menu-v3");
      var menuHeight = menu
        ? Math.ceil(menu.getBoundingClientRect().height)
        : 0;

      var top =
        window.pageYOffset +
        sourceFrame.getBoundingClientRect().top -
        menuHeight -
        12;

      var behavior =
        data.behavior === "smooth"
          ? "smooth"
          : "auto";

      window.scrollTo({
        top: Math.max(0, top),
        behavior: behavior
      });
    });
  }

  installCarrdScrollBridge();

  var profileOverlay = null;
  var profileFrame = null;
  var profilePreviousOverflow = "";
  var profilePreviousFocus = null;
  var mapOrigin = "https://syllogosmap.vercel.app";
  var initialProfile = new URL(location.href).searchParams.get("profile");
  var profilePending = Boolean(initialProfile);
  var newsletterAfterProfile = null;
  function validProfile(id) {
    return typeof id === "string" && id.length > 0 && id.length <= 512 && !/[\u0000-\u001f\/]/.test(id);
  }
  function updateProfileAddress(id) {
    var url = new URL(location.href);
    if (id) url.searchParams.set("profile",id);
    else url.searchParams.delete("profile");
    history.replaceState(history.state,"",url.href);
  }
  function closeWebsiteProfile() {
    if (!profileOverlay) return;
    profileOverlay.remove();
    profileOverlay = null;
    profileFrame = null;
    profilePending = false;
    document.body.style.overflow = profilePreviousOverflow;
    updateProfileAddress(null);
    if (profilePreviousFocus && profilePreviousFocus.isConnected) profilePreviousFocus.focus({preventScroll:true});
    if (newsletterAfterProfile) newsletterAfterProfile();
  }
  function openWebsiteProfile(id) {
    if (!validProfile(id)) {profilePending=false;updateProfileAddress(null);if(newsletterAfterProfile)newsletterAfterProfile();return;}
    if (profileOverlay) return;
    profilePending = true;
    updateProfileAddress(id);
    var newsletter = document.getElementById("sepsyg-newsletter-popup-v73");
    if (newsletter) {newsletter.classList.remove("is-open");newsletter.setAttribute("aria-hidden","true");}
    profilePreviousFocus = document.activeElement;
    profilePreviousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    var overlay = document.createElement("div");
    overlay.id = "sepsyg-website-profile";
    overlay.setAttribute("role","dialog");
    overlay.setAttribute("aria-modal","true");
    overlay.setAttribute("aria-label","Βιογραφικό θεραπευτή");
    overlay.style.cssText = "position:fixed;inset:0;z-index:2147483100;background:rgba(9,42,41,.58);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;";
    var frame = document.createElement("iframe");
    frame.title = "Βιογραφικό θεραπευτή";
    frame.style.cssText = "border:0;width:100%;height:100%;background:transparent;";
    var url = new URL(mapOrigin+"/");
    url.searchParams.set("profile",id);
    url.searchParams.set("profileOnly","1");
    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label","Κλείσιμο βιογραφικού");
    close.style.cssText = "position:absolute;top:12px;right:12px;z-index:2;border:1px solid #DCE4E1;border-radius:50%;width:40px;height:40px;background:white;color:#174B49;font-size:26px;cursor:pointer;";
    close.addEventListener("click",closeWebsiteProfile);
    overlay.appendChild(frame);
    overlay.appendChild(close);
    profileOverlay=overlay;profileFrame=frame;
    document.body.appendChild(overlay);
    frame.src=url.href;
    close.focus({preventScroll:true});
  }
  function isMapFrame(frame) {
    try {return new URL(frame.src).origin===mapOrigin && !new URL(frame.src).searchParams.has("portal");}catch(e){return false;}
  }
  function enableMapFrame(frame) {
    if(isMapFrame(frame)&&frame!==profileFrame&&frame.contentWindow)frame.contentWindow.postMessage({type:"SEPSYG_PROFILE_BRIDGE_READY"},mapOrigin);
  }
  window.addEventListener("message",function(event){
    if(event.origin!==mapOrigin||!event.data)return;
    var type=event.data.type;
    if(profileFrame && event.source===profileFrame.contentWindow){
      if(type==="SEPSYG_PROFILE_CLOSED"||type==="SEPSYG_PROFILE_UNAVAILABLE"){
        closeWebsiteProfile();
        if(type==="SEPSYG_PROFILE_UNAVAILABLE")window.alert("Το βιογραφικό δεν είναι διαθέσιμο.");
      }
      return;
    }
    var frame=Array.prototype.find.call(document.querySelectorAll("iframe"),function(f){return f.contentWindow===event.source&&isMapFrame(f);});
    if(!frame)return;
    if(type==="SEPSYG_EMBED_READY")enableMapFrame(frame);
    if(type==="SEPSYG_PROFILE_OPEN")openWebsiteProfile(event.data.id);
  });
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&profileOverlay){e.preventDefault();closeWebsiteProfile();}});
  function initWebsiteProfiles(){
    document.querySelectorAll("iframe").forEach(function(f){
      if(!isMapFrame(f))return;
      enableMapFrame(f);
      f.addEventListener("load",function(){enableMapFrame(f);});
    });
    if(initialProfile)openWebsiteProfile(initialProfile);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initWebsiteProfiles,{once:true});
  else initWebsiteProfiles();


  function applySpecial(config, root, fields, general) {
    if (config.section === "hero") {
      var bg = fields.background_image;
      var main = root.querySelector(".syg16-main");

      if (main && bg) {
        main.style.setProperty(
          "--cms-hero-image",
          'url("' + String(bg).replace(/"/g, '\\"') + '")'
        );
      }

      var oldInline = root.querySelector(".sepsyg-newsletter-cms");

      if (oldInline && oldInline.parentNode) {
        oldInline.parentNode.removeChild(oldInline);
      }

      var styleId = "sepsyg-newsletter-popup-style-v73";

      if (!document.getElementById(styleId)) {
        var style = document.createElement("style");

        style.id = styleId;

        style.textContent = [
          '#sepsyg-newsletter-popup-v73,#sepsyg-newsletter-popup-v73 *{box-sizing:border-box}',
          '#sepsyg-newsletter-popup-v73{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:22px;background:rgba(9,42,41,.58);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;visibility:hidden;transition:opacity .22s ease,visibility .22s ease;font-family:Arial,Helvetica,sans-serif}',
          '#sepsyg-newsletter-popup-v73.is-open{opacity:1;visibility:visible}',
          '#sepsyg-newsletter-popup-v73 .snp-card{position:relative;width:min(540px,100%);overflow:hidden;border:1px solid rgba(23,75,73,.14);border-radius:20px;background:#FFF9F3;box-shadow:0 30px 85px rgba(4,35,34,.30);transform:translateY(12px) scale(.985);transition:transform .22s ease}',
          '#sepsyg-newsletter-popup-v73.is-open .snp-card{transform:translateY(0) scale(1)}',
          '#sepsyg-newsletter-popup-v73 .snp-accent{height:7px;background:linear-gradient(90deg,var(--snp-teal,#008D8B),var(--snp-peach,#E1AF85))}',
          '#sepsyg-newsletter-popup-v73 .snp-inner{padding:34px 34px 30px}',
          '#sepsyg-newsletter-popup-v73 .snp-close{position:absolute;top:18px;right:18px;width:36px;height:36px;border:1px solid rgba(23,75,73,.12);border-radius:50%;background:#fff;color:#174B49;font-size:21px;line-height:1;cursor:pointer;display:grid;place-items:center}',
          '#sepsyg-newsletter-popup-v73 .snp-close:hover{background:#F4ECE5}',
          '#sepsyg-newsletter-popup-v73 .snp-eyebrow{display:block;margin:0 46px 10px 0;color:#008D8B;font-size:.69rem;font-weight:800;letter-spacing:.17em;text-transform:uppercase}',
          '#sepsyg-newsletter-popup-v73 h2{margin:0;color:#174B49;font:500 clamp(1.85rem,5vw,2.45rem)/1.08 Georgia,"Times New Roman",serif;letter-spacing:-.02em}',
          '#sepsyg-newsletter-popup-v73 .snp-text{margin:15px 0 22px;color:#627472;font-size:.95rem;line-height:1.68}',
          '#sepsyg-newsletter-popup-v73 .snp-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:9px}',
          '#sepsyg-newsletter-popup-v73 .snp-row input{width:100%;min-width:0;height:48px;border:1px solid rgba(23,75,73,.20);border-radius:10px;background:#fff;color:#263B39;padding:0 14px;font:inherit;font-size:.92rem;outline:none}',
          '#sepsyg-newsletter-popup-v73 .snp-row input:focus{border-color:#008D8B;box-shadow:0 0 0 3px rgba(0,141,139,.10)}',
          '#sepsyg-newsletter-popup-v73 .snp-submit{height:48px;border:0;border-radius:10px;padding:0 20px;background:var(--snp-peach,#E1AF85);color:#174B49;font-size:.86rem;font-weight:800;cursor:pointer;white-space:nowrap}',
          '#sepsyg-newsletter-popup-v73 .snp-submit:hover{filter:brightness(.97)}',
          '#sepsyg-newsletter-popup-v73 .snp-submit:disabled{opacity:.65;cursor:wait}',
          '#sepsyg-newsletter-popup-v73 .snp-consent{display:grid;grid-template-columns:18px 1fr;gap:9px;align-items:start;margin-top:13px;color:#71817E;font-size:.72rem;line-height:1.48;text-align:left}',
          '#sepsyg-newsletter-popup-v73 .snp-consent input{width:16px;height:16px;margin:2px 0 0;accent-color:#008D8B}',
          '#sepsyg-newsletter-popup-v73 .snp-status{min-height:20px;margin-top:10px;color:#174B49;font-size:.76rem;line-height:1.45}',
          '#sepsyg-newsletter-popup-v73 .snp-later{display:block;margin:11px auto 0;border:0;background:transparent;color:#71817E;font-size:.76rem;text-decoration:underline;text-underline-offset:3px;cursor:pointer}',
          '#sepsyg-newsletter-popup-v73 .snp-success{display:none;padding:14px 0 3px;color:#174B49;font-weight:700;text-align:center}',
          '#sepsyg-newsletter-popup-v73.is-success form,#sepsyg-newsletter-popup-v73.is-success .snp-text{display:none}',
          '#sepsyg-newsletter-popup-v73.is-success .snp-success{display:block}',
          '@media(max-width:560px){#sepsyg-newsletter-popup-v73{padding:16px}#sepsyg-newsletter-popup-v73 .snp-inner{padding:30px 22px 24px}#sepsyg-newsletter-popup-v73 .snp-row{grid-template-columns:1fr}#sepsyg-newsletter-popup-v73 .snp-submit{width:100%}}'
        ].join("");

        document.head.appendChild(style);
      }

      var popup = document.getElementById(
        "sepsyg-newsletter-popup-v73"
      );

      if (!popup) {
        popup = document.createElement("div");

        popup.id = "sepsyg-newsletter-popup-v73";
        popup.setAttribute("role", "dialog");
        popup.setAttribute("aria-modal", "true");
        popup.setAttribute(
          "aria-labelledby",
          "sepsyg-newsletter-popup-title-v73"
        );

        popup.innerHTML =
          '<div class="snp-card">' +
            '<div class="snp-accent" aria-hidden="true"></div>' +
            '<button type="button" class="snp-close" aria-label="Κλείσιμο">×</button>' +
            '<div class="snp-inner">' +
              '<span class="snp-eyebrow"></span>' +
              '<h2 id="sepsyg-newsletter-popup-title-v73"></h2>' +
              '<p class="snp-text"></p>' +
              '<form novalidate>' +
                '<div class="snp-row">' +
                  '<input type="email" autocomplete="email" required>' +
                  '<button class="snp-submit" type="submit"></button>' +
                '</div>' +
                '<label class="snp-consent">' +
                  '<input type="checkbox" required>' +
                  '<span></span>' +
                '</label>' +
                '<div class="snp-status" role="status" aria-live="polite"></div>' +
                '<button type="button" class="snp-later">Όχι τώρα</button>' +
              '</form>' +
              '<div class="snp-success">✓ Η εγγραφή ολοκληρώθηκε. Ευχαριστούμε!</div>' +
            '</div>' +
          '</div>';

        document.body.appendChild(popup);

        var closePopup = function () {
          popup.classList.remove("is-open");

          try {
            sessionStorage.setItem(
              "sepsyg_newsletter_popup_dismissed",
              "1"
            );
          } catch (error) {}

          setTimeout(function () {
            popup.setAttribute("aria-hidden", "true");
          }, 240);
        };

        popup
          .querySelector(".snp-close")
          .addEventListener("click", closePopup);

        popup
          .querySelector(".snp-later")
          .addEventListener("click", closePopup);

        popup.addEventListener("mousedown", function (event) {
          if (event.target === popup) {
            event.preventDefault();
          }
        });

        var form = popup.querySelector("form");

        form.addEventListener("submit", function (event) {
          event.preventDefault();

          var emailInput =
            popup.querySelector('input[type="email"]');

          var consentInput =
            popup.querySelector('input[type="checkbox"]');

          var submit =
            popup.querySelector(".snp-submit");

          var status =
            popup.querySelector(".snp-status");

          var email =
            String(emailInput.value || "").trim();

          var consent =
            !!consentInput.checked;

          if (!email) {
            status.textContent = "Γράψε το email σου.";
            emailInput.focus();
            return;
          }

          if (!consent) {
            status.textContent =
              "Χρειάζεται να επιλέξεις τη συγκατάθεση για την ενημέρωση.";
            consentInput.focus();
            return;
          }

          submit.disabled = true;
          status.textContent = "Γίνεται η εγγραφή…";

          fetch(
            "https://hmerologiosillogou.vercel.app/api/newsletter-signup",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                email: email,
                consent: true,
                source: "carrd-popup"
              })
            }
          )
            .then(function (response) {
              return response
                .json()
                .catch(function () {
                  return {};
                })
                .then(function (payload) {
                  if (!response.ok) {
                    throw new Error(
                      payload.code || "NEWSLETTER_FAILED"
                    );
                  }

                  return payload;
                });
            })
            .then(function (payload) {
              try {
                localStorage.setItem(
                  "sepsyg_newsletter_subscribed",
                  "1"
                );

                sessionStorage.removeItem(
                  "sepsyg_newsletter_popup_dismissed"
                );
              } catch (error) {}

              popup.classList.add("is-success");

              var success =
                popup.querySelector(".snp-success");

              success.textContent =
                payload.alreadySubscribed
                  ? "✓ Είσαι ήδη στη λίστα ενημέρωσης."
                  : "✓ Η εγγραφή ολοκληρώθηκε. Ευχαριστούμε!";

              setTimeout(function () {
                popup.classList.remove("is-open");
                popup.setAttribute(
                  "aria-hidden",
                  "true"
                );
              }, 1500);
            })
            .catch(function () {
              status.textContent =
                "Δεν ολοκληρώθηκε η εγγραφή. Δοκίμασε ξανά.";

              submit.disabled = false;
            });
        });
      }

      if (popup) {
        popup.style.setProperty(
          "--snp-teal",
          fields.style_section_background || "#008D8B"
        );

        popup.style.setProperty(
          "--snp-peach",
          fields.style_accent_color || "#E1AF85"
        );

        var set = function (
          selector,
          value,
          fallback
        ) {
          var node =
            popup.querySelector(selector);

          if (node) {
            node.textContent =
              value || fallback || "";
          }
        };

        set(
          ".snp-eyebrow",
          fields.newsletter_eyebrow,
          "Newsletter"
        );

        set(
          "h2",
          fields.newsletter_title,
          "Μείνε κοντά στις δράσεις μας"
        );

        set(
          ".snp-text",
          fields.newsletter_text,
          "Εγγράψου στο newsletter μας για να ενημερώνεσαι για νέες δράσεις, σεμινάρια και ανακοινώσεις του Συλλόγου."
        );

        set(
          ".snp-consent span",
          fields.newsletter_consent,
          "Συμφωνώ να λαμβάνω ενημερώσεις μέσω email από τον Σύλλογο."
        );

        var input =
          popup.querySelector(
            'input[type="email"]'
          );

        if (input) {
          input.placeholder =
            fields.newsletter_placeholder ||
            "Το email σου";
        }

        var button =
          popup.querySelector(
            ".snp-submit"
          );

        if (button) {
          button.textContent =
            fields.newsletter_button ||
            "Εγγραφή";
        }

        function scheduleNewsletter() {
          if (profilePending || profileOverlay || popup.dataset.scheduled || popup.classList.contains("is-open")) return;
          var subscribed=false, dismissed=false;
          try {
            subscribed=localStorage.getItem("sepsyg_newsletter_subscribed")==="1";
            dismissed=sessionStorage.getItem("sepsyg_newsletter_popup_dismissed")==="1";
          }catch(error){}
          if(subscribed||dismissed||popup.classList.contains("is-success"))return;
          popup.dataset.scheduled="1";
          setTimeout(function(){
            delete popup.dataset.scheduled;
            if(profilePending||profileOverlay)return;
            try {
              if(localStorage.getItem("sepsyg_newsletter_subscribed")==="1"||sessionStorage.getItem("sepsyg_newsletter_popup_dismissed")==="1")return;
            }catch(error){}
            if(popup.dataset.shown==="1")return;
            popup.dataset.shown="1";
            popup.removeAttribute("aria-hidden");
            popup.classList.add("is-open");
            var emailField=popup.querySelector('input[type="email"]');
            setTimeout(function(){if(emailField&&popup.classList.contains("is-open")&&!profilePending)emailField.focus();},260);
          },650);
        }
        newsletterAfterProfile=scheduleNewsletter;
        scheduleNewsletter();
      }
    }
  }

  function fetchSection(section) {
    return fetch(
      API +
        "?section=" +
        encodeURIComponent(section) +
        "&_=" +
        Date.now(),
      {
        cache: "no-store"
      }
    )
      .then(function (response) {
        return response.ok
          ? response.json()
          : null;
      })
      .then(function (payload) {
        return payload &&
          payload.section &&
          payload.section.fields
          ? payload.section.fields
          : {};
      })
      .catch(function () {
        return {};
      });
  }

  function bind(config) {
    var root =
      document.querySelector(config.root);

    if (!root) return;

    Promise.all([
      fetchSection(config.section),
      fetchSection("general")
    ]).then(function (results) {
      var fields =
        results[0] || {};

      var general =
        results[1] || {};

      (config.mappings || []).forEach(
        function (item) {
          applyMapping(
            root,
            fields,
            item
          );
        }
      );

      applyGeneral(
        root,
        general,
        config.generalMappings || []
      );

      applyStyleVars(
        root,
        fields
      );

      applySpecial(
        config,
        root,
        fields,
        general
      );

      window.dispatchEvent(
        new CustomEvent(
          "SEPSYG_CMS_APPLIED",
          {
            detail: {
              section: config.section,
              fields: fields,
              general: general
            }
          }
        )
      );
    });
  }

  // Testimonials below the existing Carrd activities block.
  function installTestimonials() {
    var anchor = document.getElementById("sepsyg-activities-v1");
    if (!anchor || document.getElementById("sepsyg-home-testimonials")) return;
    var section = document.createElement("section");
    section.id = "sepsyg-home-testimonials";
    section.hidden = true;
    section.style.cssText = "max-width:1120px;margin:36px auto;padding:24px 16px;color:#174B49;font-family:Arial,sans-serif;text-align:left";
    anchor.insertAdjacentElement("afterend",section);
    function el(tag, value, css) { var n=document.createElement(tag); n.textContent=value||""; if(css)n.style.cssText=css;return n; }
    fetch("https://hmerologiosillogou.vercel.app/api/actions?route=feedback",{cache:"no-store"})
      .then(function(r){if(!r.ok)throw Error();return r.json();})
      .then(function(d){
        if(!d.ok||!Array.isArray(d.items)||!d.items.length)return;
        section.appendChild(el("h2","Τι κρατούν οι συμμετέχοντες","font:500 32px Georgia,serif;margin:0 0 20px;text-align:center"));
        var groups=new Map();
        d.items.forEach(function(item){if(!groups.has(item.event))groups.set(item.event,[]);groups.get(item.event).push(item);});
        var grid=el("div","","display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:16px");
        Array.from(groups.entries()).slice(0,3).forEach(function(pair){
          var event=pair[0],items=pair[1],card=el("article","","padding:20px;border:1px solid #dce5df;border-radius:16px;background:#fff9f3;min-width:0");
          card.appendChild(el("h3",items[0].title,"font:600 19px/1.35 Georgia,serif;margin:0 0 6px"));
          card.appendChild(el("p",new Date(event+"T12:00:00").toLocaleDateString("el-GR",{dateStyle:"long"}),"font-size:12px;color:#627472;margin:0 0 15px"));
          items.slice(0,2).forEach(function(item){
            var quote=el("blockquote","","margin:0 0 14px;padding:12px 0;border-top:1px solid #dce5df");
            quote.appendChild(el("span","“","font:40px/1 Georgia,serif;color:#008D8B"));
            quote.appendChild(el("p",item.comment,"font-size:14px;line-height:1.6;overflow-wrap:anywhere;white-space:pre-wrap;margin:0 0 8px;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden"));
            quote.appendChild(el("strong",item.name,"font-size:12px"));card.appendChild(quote);
          });
          var link=el("a","Δες περισσότερα →","display:inline-block;color:#006B68;font-size:14px;font-weight:bold;text-decoration:underline");
          link.href="https://hmerologiosillogou.vercel.app/events?event="+encodeURIComponent(event)+"#testimonials";card.appendChild(link);grid.appendChild(card);
        });
        section.appendChild(grid);section.hidden=false;
      }).catch(function(){section.remove();});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",installTestimonials,{once:true});
  else installTestimonials();

  window.SEPSYGCMS = {
    bind: bind
  };
})();

