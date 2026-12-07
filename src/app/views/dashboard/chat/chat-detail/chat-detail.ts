import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ChatService } from '../../../../core/services/chat.service';
import {
  ChatMessage, ChatSession, Pagination, ChatReferences, ChatRefProperty, ChatRefAction,
} from '../../../../core/models/chat.model';

@Component({
  selector: 'app-chat-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './chat-detail.html',
  styleUrl: './chat-detail.scss',
})
export class ChatDetailComponent implements OnInit {
  sessionId:  number = 0;
  session:    ChatSession | null = null;  // kept for future — currently loaded from list
  messages:   ChatMessage[] = [];
  pagination: Pagination | null = null;
  isLoading   = false;
  isLoadingMore = false;
  page        = 1;
  limit       = 30;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private chatService: ChatService,
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.sessionId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadMessages(true);
  }

  loadMessages(initial = false): void {
    if (initial) { this.isLoading = true; this.messages = []; this.page = 1; }
    else           this.isLoadingMore = true;

    this.chatService.getMessages(this.sessionId, this.page, this.limit).subscribe({
      next: (res) => {
        // API returns newest-first — reverse to show chronologically oldest→newest
        const incoming = [...res.data].reverse();
        // Prepend older messages before existing ones
        this.messages   = [...incoming, ...this.messages];
        this.pagination = res.pagination;
        this.isLoading  = this.isLoadingMore = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = this.isLoadingMore = false;
        this.cdr.detectChanges();
      },
    });
  }

  loadOlder(): void {
    if (!this.pagination || this.page >= this.pagination.pages) return;
    this.page++;
    this.loadMessages(false);
  }

  get hasOlderMessages(): boolean {
    return !!this.pagination && this.page < this.pagination.pages;
  }

  /** Convert basic markdown to safe HTML for display */
  renderContent(text: string | null): SafeHtml {
    if (!text) return this.sanitizer.bypassSecurityTrustHtml('');
    let html = text
      .replace(/&/g,  '&amp;')
      .replace(/</g,  '&lt;')
      .replace(/>/g,  '&gt;')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g,     '<em>$1</em>')
      .replace(/\[(.*?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

    // Turn consecutive "- item" lines into a <ul>
    html = html.replace(/(?:^|\n)((?:- .*(?:\n|$))+)/g, (block) => {
      const items = block.trim().split('\n').map((l) => l.replace(/^- /, '').trim());
      return '\n<ul>' + items.map((i) => `<li>${i}</li>`).join('') + '</ul>';
    });
    html = html.replace(/\n/g, '<br>').replace(/<br>(<ul>)/g, '$1').replace(/(<\/ul>)<br>/g, '$1');
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  isUserMessage(msg: ChatMessage): boolean {
    return msg.role === 'user';
  }

  isAssistantMessage(msg: ChatMessage): boolean {
    return msg.role === 'assistant';
  }

  goBack(): void {
    this.router.navigate(['/dashboard/chat']);
  }

  // ── References — the cards/tables the mobile app draws alongside an answer ──

  refs(msg: ChatMessage): ChatReferences | null {
    return msg.references || null;
  }

  hasRefs(msg: ChatMessage): boolean {
    const r = this.refs(msg);
    if (!r) return false;
    return !!(
      (r.properties?.length) || (r.projects?.length) || (r.news?.length) ||
      (r.facts?.length) || (r.plans?.length) || (r.actions?.length) ||
      (r.questions?.length) || r.listing || r.no_match
    );
  }

  sourcesLabel(r: ChatReferences): string {
    const parts: string[] = [];
    if (r.properties?.length) parts.push(`${r.properties.length} listing${r.properties.length > 1 ? 's' : ''}`);
    if (r.projects?.length)   parts.push(`${r.projects.length} compound${r.projects.length > 1 ? 's' : ''}`);
    if (r.news?.length)       parts.push(`${r.news.length} news item${r.news.length > 1 ? 's' : ''}`);
    return parts.join(' · ');
  }

  /** English name/title, falling back to Arabic — this dashboard's UI is English-first. */
  name(obj: { name_ar?: string | null; name_en?: string | null } | null | undefined): string {
    if (!obj) return '';
    return obj.name_en?.trim() || obj.name_ar?.trim() || '';
  }

  propertyTitle(p: ChatRefProperty): string {
    return p.title_en?.trim() || p.title_ar?.trim() || `Unit #${p.id ?? ''}`;
  }

  propertyImage(p: ChatRefProperty): string | null {
    return (p.images && p.images.length) ? p.images[0] : null;
  }

  propertyCompoundName(p: ChatRefProperty): string {
    return this.name(p.compound) || this.name(p.project);
  }

  fmtPrice(price: number | string | null | undefined): string | null {
    const n = typeof price === 'string' ? parseFloat(price) : price;
    if (n === null || n === undefined || Number.isNaN(n)) return null;
    return `EGP ${Math.round(n).toLocaleString()}`;
  }

  /** Short summary of a payment plan: down payment, duration, monthly figure. */
  planSummary(plan: Record<string, unknown>): string {
    const pct   = plan['down_payment_percent'];
    const years = plan['years'];
    const inst  = plan['installment_amount'];
    const freq  = plan['frequency'];
    const parts: string[] = [];
    if (plan['is_cash']) parts.push('Cash');
    if (typeof pct === 'number')   parts.push(`${pct}% down`);
    if (typeof years === 'number' && years > 0) parts.push(`${years} year${years > 1 ? 's' : ''}`);
    if (typeof inst === 'number' && freq) parts.push(`${this.fmtPrice(inst)} / ${freq}`);
    if (plan['is_offer']) parts.push('Offer');
    return parts.join(' · ') || 'Payment plan';
  }

  actionLabel(a: ChatRefAction): string {
    const n = this.name(a) || `#${a.entity_id}`;
    const verbs: Record<string, string> = {
      follow: 'Followed', unfollow: 'Unfollowed', save: 'Saved', unsave: 'Unsaved',
    };
    const verb = verbs[a.action] || a.action;
    return a.changed ? `${verb} ${n}` : `${verb} ${n} (already was)`;
  }

  objectEntries(o: Record<string, unknown> | null | undefined): [string, unknown][] {
    return o ? Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== '') : [];
  }
}
