import { render, screen } from '@testing-library/react-native'
import WelcomeScreen from '@/app/index'

describe('WelcomeScreen', () => {
  it('shows the brand and product name', async () => {
    await render(<WelcomeScreen />)

    expect(screen.getByLabelText('IBSystems')).toBeOnTheScreen()
    expect(screen.getByText('Check-in IBSystems')).toBeOnTheScreen()
  })
})
