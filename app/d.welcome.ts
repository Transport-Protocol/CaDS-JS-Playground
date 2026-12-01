import { Component, OnInit, EventEmitter } from '@angular/core';

@Component({
  selector: 'cads-welcome',
  templateUrl: '../templates/cads_welcome.html'
})

export class CADS_Welcome implements OnInit{ 

  ngOnInit() {
    // callTheTwitterFunction() lived in js/workaround.js, which index.html no
    // longer loads; the call threw on every visit. The template keeps the link.
    console.log("= Welcome Page loaded... =");
  }
}