import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormatoPagina } from './formato-pagina';

describe('FormatoPagina', () => {
  let component: FormatoPagina;
  let fixture: ComponentFixture<FormatoPagina>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormatoPagina],
    }).compileComponents();

    fixture = TestBed.createComponent(FormatoPagina);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
