(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var pageRegions = [".topbar", ".site-header", "#main", ".site-footer", ".skip-link"];

  function setPageInert(state) {
    pageRegions.forEach(function (sel) {
      var el = $(sel);
      if (el) el.toggleAttribute("inert", !!state);
    });
  }

  /* ------------------------------------------------------------- шапка --- */

  var header = $(".site-header");
  var ticking = false;

  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", (window.pageYOffset || document.documentElement.scrollTop) > 8);
    ticking = false;
  }

  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScroll);
  }, { passive: true });
  onScroll();

  /* ---------------------------------------------------- мобильное меню --- */

  var navToggle = $(".nav-toggle");
  var mobileNav = $("#mobileNav");
  var navClose = $(".nav-close");

  function trapFocus(container, event) {
    var focusable = $$("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])", container)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function setNav(open) {
    if (!mobileNav) return;
    mobileNav.hidden = !open;
    document.body.classList.toggle("is-locked", open);
    if (navToggle) navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    setPageInert(open);
    if (open) {
      if (navClose) navClose.focus();
    } else if (navToggle) {
      navToggle.focus();
    }
  }

  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", function () { setNav(mobileNav.hidden); });
  }

  if (mobileNav) {
    if (navClose) navClose.addEventListener("click", function () { setNav(false); });
    $$("a", mobileNav).forEach(function (link) {
      link.addEventListener("click", function () { setNav(false); });
    });
  }

  /* -------------------------------------------------------- вечера --- */

  $$("[data-event-date]").forEach(function (tag) {
    var card = tag.closest(".event-card");
    if (!card) return;
    var parts = tag.getAttribute("data-event-date").split("-");
    var eventEnd = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 23, 59, 59);
    if (new Date() > eventEnd) {
      tag.textContent = "Афиша вечеров";
      var special = $(".event-card__special", card);
      if (special) special.hidden = true;
      var link = $(".event-card__link", card);
      if (link) link.hidden = true;
    }
  });

  $$("[data-event-booking]").forEach(function (link) {
    link.addEventListener("click", function () {
      var occasion = $("#b-occasion");
      var comment = $("#b-comment");
      var value = link.getAttribute("data-event-booking");
      if (occasion) {
        var other = $$("option", occasion).filter(function (option) {
          return option.textContent.trim() === "Другое";
        })[0];
        if (other) occasion.value = other.value;
      }
      if (comment && !comment.value.trim()) comment.value = "Хочу забронировать: " + value;
    });
  });

  /* ------------------------------------------------------------- залы --- */

  var hallTabs = $$(".hall-tab");

  function selectHall(tab) {
    hallTabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.setAttribute("tabindex", on ? "0" : "-1");
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
  }

  hallTabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { selectHall(tab); });
    tab.addEventListener("keydown", function (event) {
      var key = event.key;
      if (key !== "ArrowRight" && key !== "ArrowLeft" && key !== "Home" && key !== "End") return;
      event.preventDefault();
      var nextIndex = i;
      if (key === "ArrowRight") nextIndex = (i + 1) % hallTabs.length;
      if (key === "ArrowLeft") nextIndex = (i - 1 + hallTabs.length) % hallTabs.length;
      if (key === "Home") nextIndex = 0;
      if (key === "End") nextIndex = hallTabs.length - 1;
      hallTabs[nextIndex].focus();
      selectHall(hallTabs[nextIndex]);
    });
  });

  /* ---------------------------------------------------------- лайтбокс --- */

  var lb = $("#lightbox");
  var lbImg = $("#lightboxImg");
  var lbCaption = $("#lightboxCaption");
  var lbCounter = $("#lightboxCounter");
  var galleryItems = $$(".gallery-item");
  var lbIndex = 0;
  var lbLastFocused = null;

  function lbShow(index) {
    if (!galleryItems.length || !lbImg) return;
    lbIndex = (index + galleryItems.length) % galleryItems.length;
    var item = galleryItems[lbIndex];
    var img = $("img", item);
    lbImg.src = item.getAttribute("data-photo") || "";
    lbImg.alt = img ? (img.getAttribute("alt") || "") : "";
    if (lbCaption) lbCaption.textContent = item.getAttribute("data-caption") || "";
    if (lbCounter) lbCounter.textContent = (lbIndex + 1) + " / " + galleryItems.length;
  }

  function lbOpen(index, trigger) {
    if (!lb) return;
    lbLastFocused = trigger || document.activeElement;
    lb.hidden = false;
    lbShow(index);
    setPageInert(true);
    document.body.classList.add("is-locked");
    window.requestAnimationFrame(function () {
      var close = $(".lightbox__close", lb);
      if (close) close.focus();
    });
  }

  function lbClose() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    setPageInert(false);
    document.body.classList.remove("is-locked");
    if (lbLastFocused && typeof lbLastFocused.focus === "function") lbLastFocused.focus();
  }

  galleryItems.forEach(function (item, i) {
    item.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      lbOpen(i, item);
    });
  });

  if (lb) {
    $$("[data-lightbox-close]", lb).forEach(function (el) {
      el.addEventListener("click", lbClose);
    });
    var lbPrev = $("[data-lightbox-prev]", lb);
    var lbNext = $("[data-lightbox-next]", lb);
    if (lbPrev) lbPrev.addEventListener("click", function () { lbShow(lbIndex - 1); });
    if (lbNext) lbNext.addEventListener("click", function () { lbShow(lbIndex + 1); });
  }

  /* ----------------------------------------------------- клавиатура --- */

  document.addEventListener("keydown", function (event) {
    if (mobileNav && !mobileNav.hidden) {
      if (event.key === "Escape") { setNav(false); return; }
      if (event.key === "Tab") { trapFocus(mobileNav, event); return; }
    }

    if (!lb || lb.hidden) return;
    if (event.key === "Escape") { lbClose(); return; }
    if (event.key === "ArrowLeft") { lbShow(lbIndex - 1); return; }
    if (event.key === "ArrowRight") { lbShow(lbIndex + 1); return; }
    if (event.key === "Tab") trapFocus(lb, event);
  });

  window.addEventListener("resize", function () {
    if (mobileNav && !mobileNav.hidden && window.innerWidth > 1120) setNav(false);
  });

  /* -------------------------------------------------------- форма брони --- */

  var form = $("#bookingForm");
  var nameInput = $("#b-name");
  var phoneInput = $("#b-phone");
  var dateInput = $("#b-date");
  var timeInput = $("#b-time");
  var timeHint = $("#b-time-hint");
  var guestsInput = $("#b-guests");
  var occasionInput = $("#b-occasion");
  var hallInput = $("#b-hall");
  var commentInput = $("#b-comment");
  var formStatus = $("#formStatus");

  function setFieldError(input, message) {
    if (!input) return;
    var field = input.closest(".field");
    var error = field ? $(".field__error", field) : null;
    if (field) field.classList.toggle("is-invalid", !!message);
    if (error) error.textContent = message || "";
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function futureDateLabel(value) {
    if (!value) return "";
    var parts = value.split("-");
    return parts[2] + "." + parts[1] + "." + parts[0];
  }

  function formatISODate(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  function addMonths(date, months) {
    var target = new Date(date.getFullYear(), date.getMonth() + months, 1);
    var lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(date.getDate(), lastDay));
    return target;
  }

  function parseTime(value) {
    if (!value || value.indexOf(":") === -1) return null;
    var parts = value.split(":");
    var hours = Number(parts[0]);
    var minutes = Number(parts[1]);
    if (!isFinite(hours) || !isFinite(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    return hours * 60 + minutes;
  }

  function hoursForDate(dateValue) {
    var isWeekend = false;
    if (dateValue) {
      var day = new Date(dateValue + "T00:00:00").getDay();
      isWeekend = day === 0 || day === 6;
    }
    return { start: "12:00", end: isWeekend ? "23:00" : "22:00" };
  }

  if (form) {
    var today = new Date();
    var isoToday = formatISODate(today);
    var isoMax = formatISODate(addMonths(today, 6));
    if (dateInput) {
      dateInput.min = isoToday;
      dateInput.max = isoMax;
    }

    [nameInput, phoneInput, dateInput, timeInput].forEach(function (input) {
      if (!input) return;
      input.addEventListener("input", function () { setFieldError(input, ""); });
      input.addEventListener("change", function () { setFieldError(input, ""); });
    });

    function updateTimeConstraints() {
      if (!timeInput) return;
      var hours = hoursForDate(dateInput ? dateInput.value : "");
      var startMinutes = parseTime(hours.start);
      var endMinutes = parseTime(hours.end);
      timeInput.min = hours.start;
      timeInput.max = hours.end;

      if (timeHint) {
        timeHint.textContent = dateInput && dateInput.value
          ? "В этот день: " + hours.start + "–" + hours.end
          : "Будни: 12:00–22:00, выходные: 12:00–23:00";
      }

      if (timeInput.value) {
        var currentMinutes = parseTime(timeInput.value);
        if (currentMinutes === null || currentMinutes < startMinutes || currentMinutes > endMinutes || currentMinutes % 30 !== 0) {
          setFieldError(timeInput, "Для этой даты доступно время с " + hours.start + " до " + hours.end + " с шагом 30 минут.");
        } else {
          setFieldError(timeInput, "");
        }
      }
    }

    if (dateInput) {
      dateInput.addEventListener("input", updateTimeConstraints);
      dateInput.addEventListener("change", updateTimeConstraints);
    }
    updateTimeConstraints();

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var firstInvalid = null;
      function check(input, valid, message) {
        setFieldError(input, valid ? "" : message);
        if (!valid && !firstInvalid) firstInvalid = input;
        return valid;
      }

      var nameValue = nameInput ? nameInput.value.trim() : "";
      var phoneValue = phoneInput ? phoneInput.value.trim() : "";
      var dateValue = dateInput ? dateInput.value : "";
      var timeValue = timeInput ? timeInput.value : "";

      var nameOk = check(nameInput, nameValue.length >= 2, "Пожалуйста, укажите имя.");
      var phoneOk = check(phoneInput, (phoneValue.replace(/\D/g, "").length >= 10), "Укажите телефон — не менее 10 цифр.");
      var dateOk = false;
      if (!dateValue) {
        dateOk = check(dateInput, false, "Выберите дату.");
      } else if (dateValue < isoToday) {
        dateOk = check(dateInput, false, "Выберите сегодняшнюю или будущую дату.");
      } else if (dateValue > isoMax) {
        dateOk = check(dateInput, false, "Выберите дату в ближайшие 6 месяцев.");
      } else {
        dateOk = check(dateInput, true, "");
      }

      var timeOk = false;
      if (!timeValue) {
        timeOk = check(timeInput, false, "Выберите время.");
      } else {
        var currentMinutes = parseTime(timeValue);
        var hours = hoursForDate(dateValue);
        var startMinutes = parseTime(hours.start);
        var endMinutes = parseTime(hours.end);
        if (currentMinutes === null) {
          timeOk = check(timeInput, false, "Выберите время.");
        } else if (currentMinutes < startMinutes || currentMinutes > endMinutes) {
          timeOk = check(timeInput, false, "В этот день ресторан работает с " + hours.start + " до " + hours.end + ".");
        } else if (currentMinutes % 30 !== 0) {
          timeOk = check(timeInput, false, "Выберите время с шагом 30 минут.");
        } else {
          timeOk = check(timeInput, true, "");
        }
      }

      if (!nameOk || !phoneOk || !dateOk || !timeOk) {
        if (formStatus) formStatus.textContent = "Проверьте отмеченные поля — и нажмите кнопку ещё раз.";
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var lines = [
        "Заявка на бронирование стола — «Гармошка»",
        "",
        "Имя: " + nameValue,
        "Телефон: " + phoneValue,
        "Дата: " + futureDateLabel(dateValue),
        "Время: " + timeValue,
        "Гостей: " + (guestsInput ? guestsInput.value : ""),
        "Повод: " + (occasionInput ? occasionInput.value : ""),
        "Желаемый зал: " + (hallInput ? hallInput.value : ""),
        "Пожелания: " + ((commentInput && commentInput.value.trim()) || "—"),
        "",
        "Пожалуйста, подтвердите бронь.",
        "Сайт-концепт ресторана «Гармошка»"
      ];

      var mailto = "mailto:info@cafe-garmoshka.ru"
        + "?subject=" + encodeURIComponent("Бронирование стола — Гармошка")
        + "&body=" + encodeURIComponent(lines.join("\n"));

      if (formStatus) formStatus.textContent = "Открываем почтовое приложение… Если письмо не открылось — позвоните: +7 (473) 252-57-59.";
      window.setTimeout(function () { window.location.href = mailto; }, 80);
    });
  }
})();
