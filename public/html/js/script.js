$(document).ready(function(){
    $('.register_trigger').click(function(){
        if(window.innerWidth<769){
            $('.main_navbar nav').slideUp();
        }
        if($('.menu_trigger').html() == 'Menu'){
            $('.menu_trigger').html('Close')
        }else{
            $('.menu_trigger').html('Menu')
        }
        $('.registration_form').slideToggle();
    })
    $('.forgot_trigger').click(function(){
        if(window.innerWidth<769){
            $('.main_navbar nav').slideUp();
        }
        if($('.menu_trigger').html() == 'Menu'){
            $('.menu_trigger').html('Close')
        }else{
            $('.menu_trigger').html('Menu')
        }
        $('.forgot_password').slideToggle();
    })
    
    $('.menu_trigger').click(function(){
        if(window.innerWidth<769){
            $('.registration_form').slideUp();
            $('.forgot_password').slideUp();
        }
        $('.main_navbar nav').slideToggle();
        if($('.menu_trigger').html() == 'Menu'){
            $('.menu_trigger').html('Close')
        }else{
            $('.menu_trigger').html('Menu')
        }
    })
    
})


