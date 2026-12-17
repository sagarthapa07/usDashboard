import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { provideRouter } from '@angular/router';
import { ActivityService } from '../../core/activity.service';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { GrantMap } from './grant-map';

describe('GrantMap', () => {
  let fixture: ComponentFixture<GrantMap>;
  let component: GrantMap;
  let api: jasmine.SpyObj<Api>;

  const reply = (p: any): any => {
    const texas = p.states[0] === 'Texas';
    const item1 = texas ? [{ grantSize: '$1000 to $10,000' }, { grantSize: 'Not Available' }] : [];
    return of({ successCode: 1, result: { item1, item2: texas ? 2 : p.states.length ? 1 : 40 } });
  };

  beforeEach(async () => {
    sessionStorage.clear();
    api = jasmine.createSpyObj<Api>('Api', ['getGrantsByStateCounty']);
    api.getGrantsByStateCounty.and.callFake(reply);

    await TestBed.configureTestingModule({
      imports: [GrantMap],
      providers: [
        provideZonelessChangeDetection(),
        { provide: Api, useValue: api },
        { provide: Auth, useValue: { getMemberId: () => 1, getMemberKey: () => '1' } },
        provideRouter([]),
        { provide: ActivityService, useValue: { resume: () => null, remember: () => {}, forget: () => {} } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GrantMap);
    component = fixture.componentInstance;
  });

  afterEach(() => sessionStorage.clear());

  it('shows API counts, not fixed numbers', async () => {
    await fixture.whenStable();
    expect(component.sorted()[0].name).toBe('Texas');
    expect(component.placeCount()).toBe(40); // poora US = API ka total, states ka jod nahi

    component.toggleSelect('TX');
    await fixture.whenStable();
    expect(component.placeCount()).toBe(2);
    expect(component.placeFunding()).toBe(5500);
  });

  it('retries only the states that failed', async () => {
    api.getGrantsByStateCounty.and.callFake((p: any) =>
      p.states[0] === 'Ohio' ? throwError(() => new Error('down')) : reply(p),
    );
    await fixture.whenStable();
    expect(component.failed()).toBeTrue();

    api.getGrantsByStateCounty.and.callFake(reply);
    api.getGrantsByStateCounty.calls.reset();
    component.reload();
    expect(component.failed()).toBeFalse();
    expect(api.getGrantsByStateCounty).toHaveBeenCalledTimes(1);
  });
});
