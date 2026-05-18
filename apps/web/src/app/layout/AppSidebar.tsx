import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

// Assume these icons are imported from an icon library
import {
  CalenderIcon,
  ChevronDownIcon,
  ItemsIcon,
  PillIcon,
  UserIcon,
  ListIcon,
  ChatIcon,
  TaskIcon,
  TableIcon,
  EyeIcon,
} from '../icons';
import { useSidebar } from '../context/SidebarContext';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '../router/routes';
// import SidebarWidget from "./SidebarWidget";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
};

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const location = useLocation();
  const { t } = useTranslation();

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: 'main' | 'others';
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // const isActive = (path: string) => location.pathname === path;
  const isActive = useCallback((path: string) => location.pathname === path, [location.pathname]);

  const navItems = useMemo<NavItem[]>(
    () => [
      {
        icon: <UserIcon />,
        name: t('sideBar:patients'),
        path: ROUTES.PATIENTS,
      },
      {
        icon: <CalenderIcon />,
        name: t('sideBar:calendar', 'Calendar'),
        path: ROUTES.CALENDAR,
      },
      {
        icon: <PillIcon />,
        name: t('sideBar:drugs'),
        path: ROUTES.DRUGS,
      },
      {
        icon: <ItemsIcon />,
        name: t('sideBar:items', 'Items'),
        path: ROUTES.ITEMS,
      },
      {
        icon: <TableIcon />,
        name: t('sideBar:audit', 'Audit'),
        path: ROUTES.AUDIT,
      },
      {
        icon: <TaskIcon />,
        name: t('sideBar:treatmentTypes'),
        path: ROUTES.TREATMENT_TYPES,
      },
      {
        icon: <EyeIcon />,
        name: t('sideBar:diagnosticTypes', 'Tipo di diagnosi'),
        path: ROUTES.DIAGNOSTIC_TYPES,
      },
      {
        icon: <ListIcon />,
        name: t('sideBar:logs', 'Logs'),
        path: ROUTES.LOGS,
      },
      {
        icon: <ChatIcon />,
        name: t('sideBar:aiAssistant', 'AI Assistant 1'),
        path: ROUTES.AI_ASSISTANT,
      },
      {
        icon: <ChatIcon />,
        name: t('sideBar:aiAssistantTwo', 'AI Assistant 2'),
        path: ROUTES.AI_ASSISTANT_TWO,
      },
    ],
    [t],
  );

  const othersItems = useMemo<NavItem[]>(() => [], []);

  useEffect(() => {
    let submenuMatched = false;
    ['main', 'others'].forEach((menuType) => {
      const items = menuType === 'main' ? navItems : othersItems;
      items.forEach((nav, index) => {
        if (nav.subItems) {
          nav.subItems.forEach((subItem) => {
            if (isActive(subItem.path)) {
              setOpenSubmenu({
                type: menuType as 'main' | 'others',
                index,
              });
              submenuMatched = true;
            }
          });
        }
      });
    });

    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [location, isActive, navItems, othersItems]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: 'main' | 'others') => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (prevOpenSubmenu && prevOpenSubmenu.type === menuType && prevOpenSubmenu.index === index) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  const renderMenuItems = (items: NavItem[], menuType: 'main' | 'others') => (
    <ul className="flex flex-col gap-2">
      {items.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, menuType)}
              className={`menu-item group ${
                openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? 'menu-item-active'
                  : 'menu-item-inactive'
              } ${!isExpanded && !isHovered && !isMobileOpen ? 'justify-center' : 'justify-start'}`}
            >
              <span
                className={`menu-item-icon-size shrink-0 ${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? 'menu-item-icon-active'
                    : 'menu-item-icon-inactive'
                }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <span className="menu-item-text truncate">{nav.name}</span>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDownIcon
                  className={`ml-auto h-4 w-4 transition-transform duration-200 ${
                    openSubmenu?.type === menuType && openSubmenu?.index === index
                      ? 'text-brand-500 rotate-180'
                      : 'text-gray-400'
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                to={nav.path}
                className={`menu-item group ${
                  isActive(nav.path) ? 'menu-item-active' : 'menu-item-inactive'
                } ${!isExpanded && !isHovered && !isMobileOpen ? 'justify-center' : 'justify-start'}`}
              >
                <span
                  className={`menu-item-icon-size shrink-0 ${
                    isActive(nav.path) ? 'menu-item-icon-active' : 'menu-item-icon-inactive'
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className="menu-item-text truncate">{nav.name}</span>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${menuType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300 ease-in-out"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : '0px',
              }}
            >
              <ul className="mt-1 flex flex-col gap-1 pr-2 pl-11">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    <Link
                      to={subItem.path}
                      className={`menu-dropdown-item ${
                        isActive(subItem.path) ? 'menu-dropdown-item-active' : 'menu-dropdown-item-inactive'
                      }`}
                    >
                      <span className="truncate">{subItem.name}</span>
                      {(subItem.new || subItem.pro) && (
                        <span className="ml-auto flex items-center gap-1">
                          {subItem.new && (
                            <span className="bg-brand-100 text-brand-600 dark:bg-brand-500/20 dark:text-brand-400 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase">
                              New
                            </span>
                          )}
                          {subItem.pro && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-600 uppercase dark:bg-amber-500/20 dark:text-amber-400">
                              Pro
                            </span>
                          )}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <aside
      className={`fixed top-0 left-0 z-50 flex h-screen flex-col border-r border-gray-200 bg-white/80 backdrop-blur-md transition-all duration-300 ease-in-out lg:mt-0 dark:border-gray-800 dark:bg-gray-900/80 ${
        isExpanded || isHovered || isMobileOpen ? 'w-[280px]' : 'w-20'
      } ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex h-20 items-center px-6 py-4">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/images/logo/logo.png"
            alt="Logo"
            className={`min-w-10 transition-all duration-300 ${
              isExpanded || isHovered || isMobileOpen ? 'h-10 w-10' : 'h-10 w-10'
            }`}
          />
          {(isExpanded || isHovered || isMobileOpen) && (
            <span className="text-2xl font-[450] tracking-tighter text-gray-900 dark:text-white">EyesUP</span>
          )}
        </Link>
      </div>

      <div className="custom-scrollbar flex flex-1 flex-col overflow-y-auto px-3 py-4">
        <nav className="space-y-8">
          <div>
            <h2
              className={`mb-4 px-4 text-xs font-semibold tracking-wider text-gray-400 uppercase transition-opacity duration-200 ${
                !isExpanded && !isHovered && !isMobileOpen ? 'opacity-0' : 'opacity-100'
              }`}
            >
              {isExpanded || isHovered || isMobileOpen ? t('sideBar:menu') : ''}
            </h2>
            {renderMenuItems(navItems, 'main')}
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
