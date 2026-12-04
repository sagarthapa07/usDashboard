import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MyInvoiceDetails } from './my-invoice-details';

describe('MyInvoiceDetails', () => {
  let component: MyInvoiceDetails;
  let fixture: ComponentFixture<MyInvoiceDetails>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyInvoiceDetails]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MyInvoiceDetails);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
