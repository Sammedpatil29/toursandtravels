(function ($) {
  "use strict";

  $(document).on('click', '.dropdown-icon', function () {
    $(this).toggleClass('active').next('ul, .mega-menu').slideToggle();
    $(this).parent().siblings().children('ul, .mega-menu').slideUp();
    $(this).parent().siblings().children('.active').removeClass('active');
  });

  $(document).on('click', '.sidebar-button', function () {
    $('.main-menu').toggleClass('show-menu');
  });

  $(document).on('click', '.menu-close-btn', function () {
    $('.main-menu').removeClass('show-menu');
  });

  window.addEventListener('scroll', function () {
    const header = document.querySelector('header.header-area, .dashboard-sidebar-wrapper');
    if (header) {
      header.classList.toggle('sticky', window.scrollY > 0);
    }
  });

  if ($.fn.counterUp && $('.counter').length) {
    $('.counter').counterUp({
      delay: 10,
      time: 1000
    });
  }

  $('.location-area').each(function () {
    var dealName = $(this).children('.location-list');
    if (dealName.width() >= $(this).width()) {
      dealName.addClass('scrollTextAni');
    }
  });
}(jQuery));
