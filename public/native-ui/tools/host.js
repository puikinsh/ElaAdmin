export default {
  slug: 'elaadmin', name: 'ElaAdmin', color: '#047E6B',
  mount: 'main.content',
  hide: ':scope > .d-flex:has([data-page-tools]), :scope > .row',
  widgets: ':scope > .row',
  card: 'card mb-0',
  body: 'card-body',
  heading: 'h5 card-title',
  primary: 'btn btn-primary',
  secondary: 'btn btn-outline-secondary',
  input: 'form-control',
  table: 'table table-striped',
  title: 'h4 mb-0',
  destinations: {
    signin: 'page-login.html',
    signup: 'page-register.html',
    components: 'ui-buttons.html',
    guide: 'documentation.html'
  }
};
