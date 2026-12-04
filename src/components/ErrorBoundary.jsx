import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('UI error', error, info); }
  render() {
    if (this.state.error) {
      return (
        <div style={{padding:24,fontFamily:'sans-serif'}}>
          <h2 style={{color:'#800000'}}>Something went wrong</h2>
          <pre style={{whiteSpace:'pre-wrap',fontSize:12,background:'#FBF7F7',padding:12,border:'1px solid #E5E7EB'}}>{String(this.state.error?.message||this.state.error)}</pre>
          <button onClick={()=>window.location.reload()} style={{marginTop:12,padding:'8px 12px',background:'#800000',color:'#fff',border:0,borderRadius:4}}>Reload</button>
        </div>
      );
    }
    return this.props.children;
  }
}
