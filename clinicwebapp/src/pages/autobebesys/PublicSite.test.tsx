import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LandingPage from '../LandingPage';
import Contact from './Contact';
import Platforms from './Platforms';
import SecurityWork from './SecurityWork';
import CaseStudies from './CaseStudies';
import PenTesting from './PenTesting';
import PublicLayout from '../../components/PublicLayout';
import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import contactService from '../../services/contactService';

jest.mock('../../services/contactService', () => ({ sendSupportMessage: jest.fn() }));
const send = contactService.sendSupportMessage as jest.MockedFunction<typeof contactService.sendSupportMessage>;

beforeEach(() => {
  jest.clearAllMocks();
  window.scrollTo = jest.fn();
  HTMLElement.prototype.scrollIntoView = jest.fn();
});

test('the public site leads with AI services and keeps clinic and product access', () => {
  const { container } = render(<MemoryRouter><LandingPage /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Enterprise AI');
  expect(container.querySelector('img.ab-scene')).toHaveAttribute('src', '/images/rockies.webp');
  expect(screen.getByText('AI security & governance')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Our apps' })).toHaveAttribute('href', '/platforms');
  expect(screen.getAllByRole('link', { name: 'Clinic sign-in' })[0]).toHaveAttribute('href', '/login');
  expect(screen.getByRole('link', { name: 'Security' })).toHaveAttribute('href', '/security');
  expect(screen.getByRole('link', { name: 'Security work' })).toHaveAttribute('href', '/security');
  expect(screen.getByRole('link', { name: /Read the security work/ })).toHaveAttribute('href', '/security');
});

test('security reviews are published as evidence with a security enquiry link', () => {
  render(<MemoryRouter><SecurityWork /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Security work, in brief');
  expect(screen.getByRole('heading', { name: 'Does the API enforce the rule the screen shows?' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Where can a request reach a query?' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Could a new team rebuild it from a clean checkout?' })).toBeVisible();
  expect(screen.getByText('Three recent security reviews for a Canadian software company, published anonymously. Each sets out the question, what was reviewed and what the work found.')).toBeVisible();
  expect(screen.getByText('Client names and details that could identify the system are withheld. These notes describe work I have done; they are not a client endorsement or a security certification.')).toBeVisible();
  expect(screen.getByText(/not a client endorsement or a security certification/)).toBeVisible();
  expect(screen.getByRole('link', { name: /Discuss a security review/ })).toHaveAttribute('href', '/contact?topic=security');
  expect(screen.getByRole('link', { name: '780-278-5588' })).toHaveAttribute('href', 'tel:+17802785588');
  expect(screen.getByRole('link', { name: 'bert@autobebesys.com' })).toHaveAttribute('href', 'mailto:bert@autobebesys.com');
  expect(screen.getByRole('region', { name: 'Read the rule. Then read the code.' })).toBeVisible();
  expect(screen.getByRole('region', { name: 'Can your system show where the rule is enforced?' })).toBeVisible();
});

test('the security page records incident recovery, DDoS response and performance work', () => {
  render(<MemoryRouter><SecurityWork /></MemoryRouter>);
  expect(screen.getByRole('region', { name: 'When the problem is already live.' })).toBeVisible();
  for (const title of ['Privacy issue', 'Post-attack recovery', 'Ransom letter and DDoS', 'Performance tuning']) {
    expect(screen.getByRole('heading', { name: title })).toBeVisible();
  }
  expect(screen.getByText('I fixed a privacy issue with a session swap and confirmed the exposure was closed.')).toBeVisible();
  expect(screen.getByText('I handled the clean-up, rebuilt servers, and restored network and database services.')).toBeVisible();
  expect(screen.getByText('I worked through a hacker’s ransom letter and a distributed-denial-of-service (DDoS) attack.')).toBeVisible();
  expect(screen.getByText('I tuned system performance in production.')).toBeVisible();
});

test('the security page renders in the public layout and marks the nav item current', () => {
  render(<MemoryRouter initialEntries={['/security']}><PublicLayout><SecurityWork /></PublicLayout></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Security' })).toHaveAttribute('aria-current', 'location');
  expect(document.title).toBe('Security work, in brief | Autobebe Systems');
});

test('case studies page covers AI products and anonymous security reviews', () => {
  const { container } = render(<MemoryRouter><CaseStudies /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('AI and security, in practice');
  for (const title of [
    'Four minutes saved per claim',
    'An AI intake app that keeps each clinic’s patients inside its clinic',
    'An AI assistant that can’t move money on its own',
    'Searchable testimony, with the chain of custody intact',
    'A vision pipeline that won’t invent its numbers',
    'The network gate was in the browser. The API took any token.',
    'The main site was well defended. A subsidiary site carried the risk.',
    'The portal held. The email domain was the way in.',
    'Zero web vulnerabilities — and a 2014 repository',
    'The website was fine. The SSH server was six years unsupported.',
  ]) {
    expect(screen.getByRole('heading', { name: title })).toBeVisible();
  }
  expect(container.querySelectorAll('.ab-work article')).toHaveLength(10);
  expect(screen.getByRole('link', { name: /Discuss your project/ })).toHaveAttribute('href', '/contact');
  expect(screen.getByRole('link', { name: '780-278-5588' })).toHaveAttribute('href', 'tel:+17802785588');
  expect(screen.getByRole('link', { name: 'bert@autobebesys.com' })).toHaveAttribute('href', 'mailto:bert@autobebesys.com');
  expect(screen.getByRole('link', { name: /See the software-company reviews on the security page/ })).toHaveAttribute('href', '/security');
  expect(screen.queryByText(/Fortis|Finvo|realtor\.ca|Zenwire|Technology North|RoboCoach/i)).toBeNull();
});

test('the case studies page renders in the public layout and marks the nav item current', () => {
  render(<MemoryRouter initialEntries={['/case-studies']}><PublicLayout><CaseStudies /></PublicLayout></MemoryRouter>);
  const nav = within(screen.getByRole('navigation', { name: 'Main' }));
  expect(nav.getByRole('link', { name: 'Case studies' })).toHaveAttribute('aria-current', 'location');
  expect(document.title).toBe('AI & security case studies | Autobebe Systems');
});

test('pen testing guide explains AI-driven attacks and links to a security review', () => {
  render(<MemoryRouter><PenTesting /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Why pen tests matter in the age of AI-driven attacks');
  for (const title of [
    'The doors are ordinary',
    'Four snapshots from the last eight weeks',
    'What a pen test adds',
    'What good looks like now',
    'The bottleneck is the fix, not the finding',
    'The tools are more capable than a faster scanner',
    'For a small or medium business: patch first, fix early',
    'If you are breached: back online in one click',
    'Where I come in',
    'More capable.',
    'Knows more aspects.',
    'Coordinates more skills.',
    'Find it.',
    'Fix it quickly.',
    'Prove it.',
    'Isolated.',
    'Tested.',
    'One click.',
    'Recover it.',
    'Canada: roughly 125,000 documents',
    'Belgium: 1.2 million people',
    'It proves the gap instead of listing it.',
  ]) {
    expect(screen.getByRole('heading', { name: title })).toBeVisible();
  }
  expect(screen.getByText(/I do both sides of the work/)).toBeVisible();
  expect(screen.getByText(/fix what I find quickly/)).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Find it. Fix it. Prove it — before an agent gets there.' })).toBeVisible();
  for (const text of [
    /read the error and try another route/,
    /200 organisations in 14 countries/,
    /patch first, fix early/,
    /one-click backup and restore/,
    /94% of ransomware victims/,
  ]) {
    expect(screen.getAllByText(text).length).toBeGreaterThan(0);
  }
  expect(screen.getByRole('link', { name: /Discuss a security review/ })).toHaveAttribute('href', '/contact?topic=security');
  expect(screen.getByRole('link', { name: /CERT-EU, “AI-driven attacks are here/ })).toHaveAttribute('href', 'https://cert.europa.eu/blog/close-the-doors-before-the-break');
  expect(screen.getByRole('link', { name: '780-278-5588' })).toHaveAttribute('href', 'tel:+17802785588');
  expect(screen.getByRole('link', { name: 'bert@autobebesys.com' })).toHaveAttribute('href', 'mailto:bert@autobebesys.com');
});

test('the pen testing guide renders in the public layout with its title', () => {
  render(<MemoryRouter initialEntries={['/security/pen-testing']}><PublicLayout><PenTesting /></PublicLayout></MemoryRouter>);
  expect(document.title).toBe('Pen tests in the age of AI attacks | Autobebe Systems');
});

test('menu supports dismissal by keyboard', () => {
  render(<MemoryRouter><LandingPage /></MemoryRouter>);
  const menu = screen.getByRole('button', { name: 'Open navigation' });
  fireEvent.click(menu);
  expect(menu).toHaveAttribute('aria-expanded', 'true');
  fireEvent.keyDown(menu, { key: 'Escape' });
  expect(menu).toHaveAttribute('aria-expanded', 'false');
  expect(menu).toHaveFocus();
});

test('both product listings and the clinic sign-in remain accessible', () => {
  render(<MemoryRouter><Platforms /></MemoryRouter>);
  const stores = screen.getAllByRole('link', { name: 'App Store' });
  expect(stores[0]).toHaveAttribute('href', expect.stringContaining('6743717260'));
  expect(stores[1]).toHaveAttribute('href', expect.stringContaining('6744707751'));
  expect(screen.getByRole('link', { name: 'Clinic sign-in' })).toHaveAttribute('href', '/login');
});

test('demo requests use the enquiry service and retain the draft on failed delivery', async () => {
  send.mockResolvedValueOnce({ success: false, message: 'failed' })
      .mockResolvedValueOnce({ success: true, message: 'sent' });
  render(<MemoryRouter initialEntries={['/contact?topic=demo']}><Contact /></MemoryRouter>);
  expect(screen.getByRole('link', { name: '780-278-5588' })).toHaveAttribute('href', 'tel:+17802785588');
  expect(screen.getByRole('link', { name: 'bert@autobebesys.com' })).toHaveAttribute('href', 'mailto:bert@autobebesys.com');
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Sam' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'sam@example.org' } });
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Product questions' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
  expect(send).toHaveBeenCalledWith({
    name: 'Sam', email: 'sam@example.org', subject: 'Product demo', message: 'Product questions',
  });
  expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t confirm delivery');
  expect(screen.getByLabelText('Message')).toHaveValue('Product questions');
  fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Message sent');
});

test('client-side navigation moves focus to the main content', () => {
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/security" element={<PublicLayout><SecurityWork /></PublicLayout>} />
      </Routes>
    </MemoryRouter>
  );
  fireEvent.click(screen.getByRole('link', { name: 'Security' }));
  expect(screen.getByRole('heading', { name: 'Security work, in brief' })).toBeVisible();
  expect(document.getElementById('main')).toHaveFocus();
});
