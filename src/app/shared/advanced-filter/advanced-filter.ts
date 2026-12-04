import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdvancedFilterValue, DropdownItem } from '../../../datatype';
import { ADV_GRANT_SIZES, ADV_GRANT_TYPES } from '../../core/mock-data';

type SectionKey = 'date' | 'states' | 'areas' | 'size' | 'type' | 'donor';

@Component({
  selector: 'app-advanced-filter',
  imports: [FormsModule],
  templateUrl: './advanced-filter.html',
  styleUrl: './advanced-filter.scss',
})
export class AdvancedFilter {
  /* ----- Parent se aayenge (API ya dummy data) ----- */
  @Input() states: DropdownItem[] = [];
  @Input() areas: DropdownItem[] = [];
  @Input() donors: DropdownItem[] = [];

  /* ----- Parent ko jayega ----- */
  // Neeche ka Search button dabane par
  @Output() searchClick = new EventEmitter<void>();
  // Grant type checkbox badle to (sirf chips sync karne ke liye, API call nahi)
  @Output() typesChange = new EventEmitter<string[]>();
  // User ne date filter khud badla / clear kiya => parent "Closing in N days" band kar de
  @Output() dateChange = new EventEmitter<void>();

  /* Static options (key = wahi string jo API ko jati hai) */
  grantSizes = ADV_GRANT_SIZES;
  grantTypes = ADV_GRANT_TYPES;

  /* Donor list bahut badi hai (~4000), ek baar me itni hi dikhao */
  readonly donorLimit = 200;

  /* Kaunsa section khula hai */
  open: Record<SectionKey, boolean> = {
    date: true,
    states: true,
    areas: true,
    size: true,
    type: true,
    donor: false,
  };

  /* Section ke andar ke search boxes */
  stateSearch = '';
  areaSearch = '';
  donorSearch = '';

  filter: AdvancedFilterValue = this.emptyFilter();

  /* ----- Search se filter hui lists ----- */
  get filteredStates(): DropdownItem[] {
    return this.match(this.states, this.stateSearch);
  }

  get filteredAreas(): DropdownItem[] {
    return this.match(this.areas, this.areaSearch);
  }

  get filteredDonors(): DropdownItem[] {
    return this.match(this.donors, this.donorSearch).slice(0, this.donorLimit);
  }

  // Limit ki wajah se kitne donors abhi nahi dikh rahe
  get donorHidden(): number {
    return Math.max(0, this.match(this.donors, this.donorSearch).length - this.donorLimit);
  }

  /* ----- Har section me kitne selected hain (chhota count badge) ----- */
  get dateCount(): number {
    return (this.filter.from ? 1 : 0) + (this.filter.to ? 1 : 0);
  }

  get totalActive(): number {
    return (
      this.dateCount +
      this.filter.states.length +
      this.filter.areas.length +
      this.filter.grantSizes.length +
      this.filter.grantTypes.length +
      this.filter.donors.length
    );
  }

  toggleSection(key: SectionKey): void {
    this.open[key] = !this.open[key];
  }

  isChecked(list: (string | number)[], id: string | number): boolean {
    return list.includes(id);
  }

  /* Checkbox tick / untick (sirf draft, API call nahi) */
  toggleItem(list: (string | number)[], id: string | number): void {
    const i = list.indexOf(id);
    if (i >= 0) {
      list.splice(i, 1);
    } else {
      list.push(id);
    }
  }

  toggleSize(key: string): void {
    const list = this.filter.grantSizes;
    const i = list.indexOf(key);
    if (i >= 0) {
      list.splice(i, 1);
    } else {
      list.push(key);
    }
  }

  toggleType(key: string): void {
    const list = this.filter.grantTypes;
    const i = list.indexOf(key);
    if (i >= 0) {
      list.splice(i, 1);
    } else {
      list.push(key);
    }
    this.typesChange.emit([...list]);
  }

  /* ----- Date inputs (user khud badle to parent ko batao) ----- */
  setDateBy(value: string): void {
    this.filter.dateBy = value;
    this.dateChange.emit();
  }

  setFrom(value: string): void {
    this.filter.from = value;
    this.dateChange.emit();
  }

  setTo(value: string): void {
    this.filter.to = value;
    this.dateChange.emit();
  }

  /* ----- Parent yahan se draft padhta / badalta hai ----- */
  // Abhi ka selection (copy)
  snapshot(): AdvancedFilterValue {
    return {
      ...this.filter,
      states: [...this.filter.states],
      areas: [...this.filter.areas],
      grantSizes: [...this.filter.grantSizes],
      grantTypes: [...this.filter.grantTypes],
      donors: [...this.filter.donors],
    };
  }

  // Upar ke type chip se aaya selection
  setGrantTypes(keys: string[]): void {
    this.filter.grantTypes = [...keys];
  }

  // "Closing in N days" se: dateBy + from + to ek saath set (event emit nahi hota)
  setDateRange(dateBy: string, from: string, to: string): void {
    this.filter.dateBy = dateBy;
    this.filter.from = from;
    this.filter.to = to;
  }

  // Sirf date filter saaf karo (event emit nahi hota)
  clearDates(): void {
    this.filter.dateBy = 'post';
    this.filter.from = '';
    this.filter.to = '';
  }

  // Saved search lagate waqt poora filter set karna
  setFilter(v: AdvancedFilterValue): void {
    this.filter = {
      ...v,
      states: [...(v.states ?? [])],
      areas: [...(v.areas ?? [])],
      grantSizes: [...(v.grantSizes ?? [])],
      grantTypes: [...(v.grantTypes ?? [])],
      donors: [...(v.donors ?? [])],
    };
  }

  clearAll(): void {
    this.filter = this.emptyFilter();
    this.stateSearch = '';
    this.areaSearch = '';
    this.donorSearch = '';
    this.typesChange.emit([]);
    this.dateChange.emit();
  }

  private match(list: DropdownItem[], q: string): DropdownItem[] {
    const text = q.trim().toLowerCase();
    return text ? list.filter((x) => x.name.toLowerCase().includes(text)) : list;
  }

  private emptyFilter(): AdvancedFilterValue {
    return {
      dateBy: 'post',
      from: '',
      to: '',
      states: [],
      areas: [],
      grantSizes: [],
      grantTypes: [],
      donors: [],
    };
  }
}