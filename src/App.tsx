import { Component, useEffect, type ReactNode } from 'react'
import { useShop } from './store'
import { useRoute } from './lib/router'
import { Footer, Header, TabBar } from './components/Chrome'
import { CartDrawer, QuickView, Toasts } from './components/Overlays'
import { Button, Empty } from './components/ui'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import Checkout from './pages/Checkout'
import Account, { Favorites, OrderDone } from './pages/Account'
import Admin from './pages/Admin'

class Boundary extends Component<{ children: ReactNode }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  render() {
    return this.state.err ? (
      <Empty img="1f9fa" title="Что-то пошло не так" text="Страница не загрузилась. Обновите её — корзина и избранное сохранены."
        action={<Button onClick={() => { this.setState({ err: false }); location.hash = 'home' }}>На главную</Button>} />
    ) : this.props.children
  }
}

export default function App() {
  const route = useRoute()
  useEffect(() => { useShop.getState().load() }, [])

  if (route.page === 'admin') {
    return <Boundary><Admin key={route.tab} tab={route.tab} /><Toasts /></Boundary>
  }

  return (
    <>
      <Header route={route} />
      <main key={JSON.stringify(route)} className="min-h-[60vh] animate-fade">
        <Boundary>
          {route.page === 'home' && <Home />}
          {route.page === 'catalog' && <Catalog cat={route.cat} />}
          {route.page === 'favorites' && <Favorites />}
          {route.page === 'checkout' && <Checkout />}
          {route.page === 'order' && <OrderDone id={route.id} />}
          {route.page === 'account' && <Account />}
        </Boundary>
      </main>
      <Footer />
      <TabBar route={route} />
      <CartDrawer />
      <QuickView />
      <Toasts />
    </>
  )
}
